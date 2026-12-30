// Der Fürst: wer hier herrscht (Arena.def.bossKind), sein Auftritt, seine Zauber, die Glutsäulen
// (omens), sein Fall und die Beute. Wann er kommt, bestimmt die Regie; g.boss ist der Fürst,
// solange einer lebt – ihn lesen auch Anzeige, Ton und Mechaniken.
//
// Was die Fürsten der Arenen rufen, liegt bei deren Mechaniken: storm.lordCall/lordVolley,
// snow.lordVolley, hell.lordCall/lordVolley, lab.lordCall/sweep, mist.lordCall, gates.lordShift, flood.start.
// Game.draw() ruft lights und draw (Glutsäulen) an ihrer Stelle. Ihn selbst zeichnen draw/bande.ts und draw/brood.ts und
// lesen dafür, was er vorhat (ACT_…, windup), BLINK_TIME und rages; seine Bilder: art/fuerst.ts.
import type { Enemy, Omen, PickupKind } from '../entities';
import type { ArenaDef } from '../arena-def';
import type { Game } from '../game';
import type { Camera, LightSet, Renderer, RGB } from '../../gfx/renderer';
import { KINDS, SHINE } from '../../art/fuerst';
import { clamp, rand } from '../../core/util';
import { BLOOD, BURN_TIME, EYE, FLAME, LIFE_COOL, PLAYER_R, RIME, S_CHASE, S_DYING, S_RECOVER, S_SPAWN, S_WINDUP, WHITE } from '../common';
import { ASH_LORD, ENEMIES, HELL_LORD, INFERNO, MARKS, TECH_LORD } from '../data/enemies';
import type { CoreKind } from '../data/arms';
import { TIDE } from '../mechanics/flood';
import { LORD_PROOF } from '../data/waves';
import { SALT } from '../mechanics/fanal';
import { MIST_COL } from '../mechanics/mist';
import { LASER_COL } from '../mechanics/lab';
import { VOLT } from '../mechanics/storm';
import { WHITE_TIME } from '../mechanics/snow';
import { METEOR_SEAR } from '../mechanics/hell';
import { tmpDir } from './common';

const BOSS_SPAWN = 1.3;
const BOSS_DIE = 1.5;
/** Unter diesem Anteil seiner Leben gerät er in Raserei: schnellere, dichtere Zauber (kämpft er in Akten, ist es der letzte) */
const BOSS_RAGE = 0.4;
// seine Zauber: Fächer, Ring und Beschwörung reihum, der Sprung durch den Raum nach Bedarf
export const ACT_BLINK = 3,
  ACT_FAN = 0,
  ACT_RING = 1,
  ACT_SUMMON = 2;
// nur der Flutfürst: das Wasser steigt
const ACT_FLOOD = 4,
  // nur der Sturmfürst: er ruft die Gewitterfront
  ACT_STORM = 5,
  // nur der Frostfürst: er ruft den Whiteout
  ACT_WHITE = 6,
  // nur der Höllenfürst: er ruft den Funkensturm
  ACT_CINDER = 7,
  // nur der Maschinenfürst: er löst die Abriegelung aus
  ACT_LOCK = 8,
  // nur der Nebelfürst: er ruft die Nebelflut
  ACT_MIST = 9,
  // nur der Salzfürst: er hetzt das Totenlicht auf den Spieler
  ACT_LIGHT = 10;
export const BLINK_TIME = 0.32;
/** So lange steht eine Glutsäule nach dem Ausbruch (nur Schau – getroffen wird im ersten Augenblick) */
const OMEN_BURN = 0.45;

export class Lord {
  /** die Arena hat ihren eigenen Fürsten: den Aschefürsten mit seinen Glutsäulen */
  readonly ash: boolean;
  /** ... den Gebeinfürsten, der über die Fallgitter gebietet */
  readonly bone: boolean;
  /** ... den Flutfürsten, der das Wasser steigen lässt */
  readonly tide: boolean;
  /** ... den Sturmfürsten, der Blitze und die Gewitterfront ruft */
  readonly storm: boolean;
  /** ... den Frostfürsten: Reifkugeln, Eiszapfen und der Whiteout */
  readonly frost: boolean;
  /** ... den Höllenfürsten: Pechschädel, Glutbrocken und der Funkensturm */
  readonly hell: boolean;
  /** ... den Maschinenfürsten: Schneidstrahl und Abriegelung */
  readonly tech: boolean;
  /** ... den Nebelfürsten, der die Nebelflut ruft */
  readonly mist: boolean;
  /** ... oder den Salzfürsten, der das Totenlicht hetzt – ist nichts davon gesetzt, herrscht der Gruftfürst */
  readonly salt: boolean;
  /** Male der Glutsäulen, die der Asche- und der Höllenfürst aus dem Boden brechen lassen */
  omens: Omen[] = [];
  /** der wievielte Fürst zuletzt erschienen ist – und wie viele gefallen sind */
  count = 0;
  kills = 0;

  constructor(
    private readonly g: Game,
    kind: ArenaDef['bossKind'],
  ) {
    this.ash = kind === 'ash';
    this.bone = kind === 'bone';
    this.tide = kind === 'tide';
    this.storm = kind === 'storm';
    this.frost = kind === 'frost';
    this.hell = kind === 'hell';
    this.tech = kind === 'tech';
    this.mist = kind === 'mist';
    this.salt = kind === 'salt';
  }

  /** Farbe der Zauber des Fürsten dieser Arena */
  get col(): RGB {
    return SHINE[this.kind];
  }

  /** der wievielte der zehn er ist (art/fuerst.ts) */
  get kind(): number {
    return Math.max(0, KINDS.indexOf(this.g.arena.def.bossKind ?? 'gruft'));
  }

  /** Name des Fürsten dieser Arena */
  get name(): string {
    const g = this.g;
    return g.arena.def.boss ?? 'DER GRUFTFÜRST';
  }

  /** Der Fürst erscheint – möglichst mit freier Sicht auf den Spieler, damit man ihn kommen sieht. */
  appear(): void {
    const g = this.g;
    const n = ++this.count;
    const p = g.arena.randomTall(g.x, g.z, 5.5, 9);
    const e = g.brood.spawn('lord', p.x, p.z);
    if (this.ash) e.def = ASH_LORD;
    if (this.hell) e.def = HELL_LORD;
    if (this.tech) e.def = TECH_LORD;
    const { hp, step } = g.rules.lord;
    e.hp = e.maxHp = Math.round((hp + step * (n - 1)) * g.diff.bossHp);
    e.spawnT = BOSS_SPAWN;
    e.dieT = BOSS_DIE;
    e.cool = 0.7;
    g.boss = e;
    g.director.bossIn = 0;
    g.flashes.push({ x: p.x, y: e.y + 1.2, z: p.z, radius: 12, col: this.col, t: 0, life: 0.9, ball: 1.2 });
    g.parts.burst(p.x, e.y + 1.2, p.z, 50, this.col, 5, 1, 0.07, 3);
    g.shake = Math.min(2.5, g.shake + 1);
    g.sfx.bossSpawn();
  }

  /** Unter diesem Anteil seiner Leben rast er */
  get rageAt(): number {
    const { acts } = this.g.rules.lord;
    return acts > 1 ? 1 / acts : BOSS_RAGE;
  }

  rages(e: Enemy): boolean {
    // (genau am Ende des vorletzten Akts beginnt der letzte)
    return e.hp < e.maxHp * this.rageAt + (this.g.rules.lord.acts > 1 ? 1e-3 : 0);
  }

  /** Er wird getroffen. Liefert, was davon durchgeht: Mehr, als der laufende Akt noch hat, nimmt ihm keiner auf einmal. */
  hit(e: Enemy, dmg: number): number {
    const g = this.g;
    const act = e.maxHp / g.rules.lord.acts;
    // (so viel hat er noch, wenn dieser Akt vorbei ist)
    const rest = (Math.ceil(e.hp / act - 1e-3) - 1) * act;
    if (rest <= 0 || e.hp - dmg > rest) return dmg;
    const SHIELD = MARKS.shield.col;
    // er löst sich auf und steht gleich anderswo; so lange prallt alles an ihm ab
    e.act = ACT_BLINK;
    e.state = S_WINDUP;
    e.t = 0;
    e.proof = LORD_PROOF;
    const y = e.y + e.def.fly + e.def.h * 0.55;
    g.parts.burst(e.x, y, e.z, 34, SHIELD, 5, 0.7, 0.06, 2);
    g.parts.burst(e.x, y, e.z, 10, WHITE, 3.4, 0.5, 0.045, 2);
    g.flashes.push({ x: e.x, y, z: e.z, radius: 9, col: SHIELD, t: 0, life: 0.45, ball: 0.5 });
    g.rings.push({ x: e.x, z: e.z, radius: 4, col: SHIELD, t: 0, life: 0.5, glow: 0.7 });
    g.shake = Math.min(2, g.shake + 0.5);
    g.sfx.shatter();
    g.notes.tick(this.name + ' ENTZIEHT SICH', SHIELD, 2.6);
    // (der Kampf ist lang: Was er dabei verliert, bringt einen durch den nächsten Akt)
    g.rules.trove(e.x, e.z);
    return e.hp - rest;
  }

  /**
   * Der erste Fürst lässt sich Zeit, jeder weitere zaubert etwas schneller – in Raserei erst recht
   * (und je nach Schwierigkeitsgrad gemächlicher oder hastiger).
   */
  private tempo(e: Enemy): number {
    return ((this.rages(e) ? 0.62 : 1) * Math.max(0.7, 1.14 - (this.count - 1) * 0.07)) / this.g.diff.speed;
  }

  /** So lange holt er zu dem Zauber aus, den er gerade vorhat (Sekunden). */
  windup(e: Enemy): number {
    return (e.act === ACT_SUMMON ? 0.8 : e.def.windup) * Math.max(0.75, this.tempo(e));
  }

  /**
   * Der Fürst hält Abstand, umkreist den Spieler und wirkt reihum seine Zauber: Fluchfächer,
   * Fluchring, Irrlichter beschwören. Wer ihm zu nahe kommt oder sich vor ihm versteckt, dem
   * entzieht er sich mit einem Sprung durch den Raum. Schreibt die Wunschbewegung nach tmpDir.
   *
   * Der Aschefürst wirft statt Flüchen Glutgeschosse und lässt statt des Rings Glutsäulen aus
   * dem Boden brechen (siehe erupt).
   *
   * Der Höllenfürst wirft Pechschädel, ruft statt des Rings den Funkensturm und lässt Glutbrocken
   * regnen (siehe hell.lordVolley) – wer sich vor ihnen unter ein Dach rettet, unter dem bricht die Glut hervor.
   */
  step(e: Enemy, dt: number, dist: number, ux: number, uz: number): void {
    const g = this.g;
    const A = g.arena;
    const d = e.def;
    const rage = this.rages(e);
    const tempo = this.tempo(e);
    e.blind = A.sight(e.x, e.y + 1.2, e.z, g.x, g.y + EYE, g.z) ? 0 : e.blind + dt;
    e.near = dist < 3 ? e.near + dt : 0;
    tmpDir.x = tmpDir.z = 0;
    let cy = e.y + d.fly + d.h * 0.55;
    const col = this.col;

    if (e.state === S_CHASE) {
      const side = Math.sin(e.anim * 0.35 + e.seed) > 0 ? 1 : -1;
      if (dist > 9) {
        tmpDir.x = ux * d.speed;
        tmpDir.z = uz * d.speed;
      } else if (dist < 5) {
        tmpDir.x = (-ux * 0.85 - uz * side * 0.5) * d.speed;
        tmpDir.z = (-uz * 0.85 + ux * side * 0.5) * d.speed;
      } else {
        tmpDir.x = -uz * side * d.speed * 0.7;
        tmpDir.z = ux * side * d.speed * 0.7;
      }
      if (e.cool > 0 || g.dead) return;
      if (e.near > 0.6 || e.blind > 1.5 || dist > 13) {
        e.act = ACT_BLINK;
      } else {
        e.act = e.actN++ % 3;
        // genug Irrlichter unterwegs? Dann lieber noch ein Fächer
        let skulls = 0;
        for (const o of g.enemies) if (o.type === 'skull' && o.state !== S_DYING) skulls++;
        if (e.act === ACT_SUMMON && skulls >= 8) e.act = ACT_FAN;
        // der Flutfürst ruft statt des Rings das Wasser – steht es noch, bleibt es beim Ring
        if (e.act === ACT_RING && this.tide && g.flood.phase === 0 && g.flood.cool <= 0) e.act = ACT_FLOOD;
        // der Sturmfürst ruft statt des Rings die Gewitterfront – tobt sie schon, schleudert er Blitze (siehe volley)
        if (e.act === ACT_RING && this.storm && g.storm.phase === 0 && g.storm.cool <= 0) e.act = ACT_STORM;
        // der Frostfürst ruft statt des Rings den Whiteout – tobt er schon, lässt er Eiszapfen fallen (siehe volley)
        if (e.act === ACT_RING && this.frost && g.snow.force < 1 && g.snow.cool <= 0) e.act = ACT_WHITE;
        // der Höllenfürst ruft statt des Rings den Funkensturm – tobt er schon, lässt er Glutbrocken regnen (siehe volley)
        if (e.act === ACT_RING && this.hell && g.hell.phase === 0 && g.hell.cool <= 0) e.act = ACT_CINDER;
        // der Maschinenfürst löst statt des Rings die Abriegelung aus – läuft sie schon, zündet er den Schneidstrahl (siehe volley)
        if (e.act === ACT_RING && this.tech && g.lab.lockPhase === 0 && g.lab.lockCool <= 0) e.act = ACT_LOCK;
        // der Nebelfürst ruft statt des Rings die Nebelflut – steht sie schon, bleibt es beim Ring
        if (e.act === ACT_RING && this.mist && g.mist.phase === 0 && g.mist.cool <= 0) e.act = ACT_MIST;
        // der Salzfürst ruft statt des Rings das Totenlicht – sucht es schon, bleibt es beim Ring
        if (e.act === ACT_RING && this.salt && g.fanal.phase === 0 && g.fanal.cool <= 0) e.act = ACT_LIGHT;
      }
      e.state = S_WINDUP;
      e.t = 0;
      g.sfx.bossCast(e.act === ACT_BLINK);
      return;
    }

    if (e.state === S_WINDUP) {
      if (e.act === ACT_BLINK) {
        if (e.t < BLINK_TIME) return;
        // löst sich auf und setzt sich anderswo wieder zusammen
        g.parts.burst(e.x, cy, e.z, 30, col, 4, 0.6, 0.06, 1);
        g.flashes.push({ x: e.x, y: cy, z: e.z, radius: 6, col, t: 0, life: 0.3, ball: 0 });
        const p = A.randomTall(g.x, g.z, 5.5, 9);
        e.x = p.x;
        e.z = p.z;
        e.y = A.groundAt(p.x, p.z);
        cy = e.y + d.fly + d.h * 0.55;
        e.vx = e.vz = e.kx = e.kz = 0;
        e.state = S_SPAWN;
        e.t = 0;
        e.spawnT = 0.5;
        e.cool = 0.35;
        e.blind = e.near = 0;
        g.parts.burst(e.x, cy, e.z, 20, col, 3, 0.6, 0.06, 1);
        g.sfx.bossBlink();
        return;
      }
      // der Zauber sammelt sich: Funken strömen auf ihn zu
      if (Math.random() < dt * 45) {
        const a = Math.random() * 6.283,
          r = rand(0.9, 1.6);
        g.parts.spawn(e.x + Math.cos(a) * r, cy + rand(-0.7, 0.7), e.z + Math.sin(a) * r, -Math.cos(a) * r * 2.6, 0, -Math.sin(a) * r * 2.6, 0.34, 0.05, col, 0, 1);
      }
      if (e.t < this.windup(e)) return;
      if (e.act === ACT_FLOOD) {
        g.flood.start();
        g.flashes.push({ x: e.x, y: cy, z: e.z, radius: 9, col: TIDE, t: 0, life: 0.4, ball: 0 });
      } else if (e.act === ACT_STORM) {
        g.storm.lordCall(5.5 + Math.min(3, this.count) + (rage ? 1.5 : 0));
        g.flashes.push({ x: e.x, y: cy, z: e.z, radius: 9, col: VOLT, t: 0, life: 0.4, ball: 0 });
      } else if (e.act === ACT_WHITE) {
        g.snow.start(WHITE_TIME + Math.min(3, this.count) + (rage ? 1.5 : 0));
        g.flashes.push({ x: e.x, y: cy, z: e.z, radius: 9, col: RIME, t: 0, life: 0.4, ball: 0 });
      } else if (e.act === ACT_CINDER) {
        g.hell.lordCall(6 + Math.min(3, this.count) + (rage ? 1.5 : 0));
        g.flashes.push({ x: e.x, y: cy, z: e.z, radius: 9, col: INFERNO, t: 0, life: 0.4, ball: 0 });
      } else if (e.act === ACT_LOCK) {
        g.lab.lordCall(6 + Math.min(3, this.count) + (rage ? 1.5 : 0));
        g.flashes.push({ x: e.x, y: cy, z: e.z, radius: 9, col: LASER_COL, t: 0, life: 0.4, ball: 0 });
      } else if (e.act === ACT_MIST) {
        g.mist.lordCall(9 + Math.min(3, this.count) + (rage ? 1.5 : 0));
        g.flashes.push({ x: e.x, y: cy, z: e.z, radius: 9, col: MIST_COL, t: 0, life: 0.4, ball: 0 });
      } else if (e.act === ACT_LIGHT) {
        g.fanal.lordCall(5 + Math.min(3, this.count) + (rage ? 1.5 : 0));
        g.flashes.push({ x: e.x, y: cy, z: e.z, radius: 9, col: SALT, t: 0, life: 0.4, ball: 0 });
      } else if (e.act === ACT_SUMMON) {
        const n = g.director.fit('skull', (rage ? 5 : 3) + Math.min(2, this.count - 1));
        for (let i = 0; i < n; i++) {
          const a = e.seed + (i / n) * 6.283;
          const x = e.x + Math.cos(a) * 1.3,
            z = e.z + Math.sin(a) * 1.3;
          if (!A.isSolid(x, z)) g.brood.spawn('skull', x, z);
        }
        g.flashes.push({ x: e.x, y: cy, z: e.z, radius: 7, col: ENEMIES.skull.gore, t: 0, life: 0.35, ball: 0 });
        // der Gebeinfürst gebietet über die Gitter: mit seinen Irrlichtern wechseln sie außer der Reihe
        if (this.bone && g.gates.shiftIn <= 0) g.gates.lordShift();
      } else {
        // in Raserei (und ab dem dritten Fürsten) folgt jeder Salve eine zweite
        e.volley = rage || this.count >= 3 ? 1 : 0;
        e.aim = Math.random() * 6.283;
        this.volley(e, rage, dist, false);
      }
      e.state = S_RECOVER;
      e.t = 0;
      return;
    }

    // S_RECOVER
    if (e.volley > 0 && e.t >= 0.3) {
      e.volley--;
      this.volley(e, rage, dist, true);
    }
    // solange sein Schneidstrahl brennt, steht er still und hält ihn
    if (e.t >= d.recover && e.volley <= 0 && !g.lab.cutter) {
      e.state = S_CHASE;
      e.t = 0;
      e.cool = rand(1.0, 1.6) * tempo;
    }
  }

  /** Eine Salve Flüche: Fächer auf den Spieler oder Ring nach allen Seiten. second = die Nachsalve. */
  private volley(e: Enemy, rage: boolean, dist: number, second: boolean): void {
    const g = this.g;
    const dmg = e.def.damage;
    // wer beim ersten Zauber des ersten Fürsten noch nie gesprungen ist, bekommt einen Wink
    if (this.count === 1 && g.dash.count === 0 && !second) g.dash.tipT = 3.5;
    if (e.act !== ACT_FAN && this.ash) {
      this.erupt(e, second);
      return;
    }
    // der Sturmfürst lässt es um den Spieler einschlagen – steht der unter Dach, bleibt ihm nur der Ring
    if (e.act !== ACT_FAN && this.storm && g.arena.openSky(g.x, g.z)) {
      g.storm.lordVolley(e, second);
      return;
    }
    // der Frostfürst bricht Eiszapfen los: sie stürzen auf den Spieler herab, wo immer er steht
    if (e.act !== ACT_FAN && this.frost) {
      g.snow.lordVolley(e, second);
      return;
    }
    // der Höllenfürst lässt Glutbrocken regnen – wer unter einem Dach steht, unter dem bricht stattdessen die Glut hervor
    if (e.act !== ACT_FAN && this.hell) {
      if (g.arena.openSky(g.x, g.z)) g.hell.lordVolley(e, second);
      else this.erupt(e, second);
      return;
    }
    // der Maschinenfürst zündet den Schneidstrahl – einmal je Zauber, auch wenn eine Nachsalve fällig wäre
    if (e.act !== ACT_FAN && this.tech) {
      if (!second) g.lab.sweep(e, rage);
      return;
    }
    const kind = this.ash ? 2 : this.storm ? 3 : this.frost ? 4 : this.hell ? 5 : this.tech ? 6 : 1;
    if (e.act === ACT_FAN) {
      const n = 5 + (rage ? 2 : 0);
      // leicht vorgehalten, wie beim Speier; die Nachsalve zielt neu
      const lead = Math.min(0.4, dist / 6.8 / 2.5);
      const base = Math.atan2(g.z + g.pvz * lead - e.z, g.x + g.pvx * lead - e.x);
      const fan = rage ? 1.1 : 0.85;
      const sp = second ? 5.6 : 6.8;
      // der Fächer zielt auch in der Höhe: hinauf auf die Terrasse, hinab auf den Markt
      const rise = ((g.y + 0.5 - (e.y + 0.66)) * sp) / Math.max(dist, 2);
      for (let i = 0; i < n; i++) this.curse(e, base + (i / (n - 1) - 0.5) * fan, sp, dmg, kind, rise);
    } else {
      // Ring: langsam, mit Lücken zum Durchschlüpfen; die Nachsalve steht auf Lücke
      const n = Math.min(20, 12 + 2 * this.count);
      const off = e.aim + (second ? Math.PI / n : 0);
      for (let i = 0; i < n; i++) this.curse(e, off + (i / n) * 6.283, 4.4, dmg - 2, this.storm ? 3 : 1);
    }
    g.flashes.push({ x: e.x, y: e.y + 1, z: e.z, radius: 7, col: this.col, t: 0, life: 0.25, ball: 0 });
    g.sfx.spit();
  }

  curse(e: Enemy, a: number, speed: number, dmg: number, kind = 1, vy = 0): void {
    const g = this.g;
    const dx = Math.cos(a),
      dz = Math.sin(a);
    // Flüche fliegen je nach Schwierigkeitsgrad langsamer oder schneller
    const k = g.diff.speed;
    g.shots.list.push({ x: e.x + dx * 0.5, y: e.y + 0.66, z: e.z + dz * 0.5, vx: dx * speed * k, vy: vy * k, vz: dz * speed * k, life: 3.4, kind, dmg, ...(e.type === 'lord' ? { face: this.kind, rise: e.act === ACT_FAN ? 0.42 : 0 } : null) });
  }

  /**
   * Glutsäulen des Aschefürsten: Male glimmen auf dem Boden, kurz darauf bricht dort die Glut
   * hervor. Die erste Salve zielt auf den Spieler und streut um ihn herum – stehenbleiben ist
   * keine gute Idee. Die Nachsalve läuft als Spur vom Fürsten auf ihn zu.
   */
  private erupt(e: Enemy, second: boolean): void {
    const g = this.g;
    const A = g.arena;
    const dmg = e.def.damage + 4;
    if (second) {
      const dx = g.x - e.x,
        dz = g.z - e.z;
      const l = Math.hypot(dx, dz) || 1;
      const n = Math.min(10, Math.ceil(l / 1.5) + 2);
      for (let i = 1; i <= n; i++) {
        const x = e.x + (dx / l) * i * 1.5,
          z = e.z + (dz / l) * i * 1.5;
        if (!A.isSolid(x, z)) this.omens.push({ x, z, r: 1, t: 0, at: 0.55 + i * 0.11, dmg });
      }
    } else {
      const n = Math.min(8, 4 + this.count);
      for (let i = 0; i < n; i++) {
        // die erste dorthin, wo der Spieler gleich steht
        let x = g.x + g.pvx * 0.45,
          z = g.z + g.pvz * 0.45;
        if (i > 0) {
          const a = e.aim + (i / (n - 1)) * 6.283,
            d = rand(1.7, 3.6);
          x = g.x + Math.cos(a) * d;
          z = g.z + Math.sin(a) * d;
        }
        if (!A.isSolid(x, z)) this.omens.push({ x, z, r: 1.15, t: 0, at: 0.85 + i * 0.12, dmg });
      }
    }
    g.flashes.push({ x: e.x, y: e.y + 1, z: e.z, radius: 7, col: this.col, t: 0, life: 0.25, ball: 0 });
    g.sfx.omen();
  }

  update(dt: number): void {
    const g = this.g;
    if (g.boss) g.boss.proof = Math.max(0, g.boss.proof - dt);
    if (!this.omens.length) return;
    const A = g.arena;
    // wo es Höhenstufen gibt, liegt das Mal auf dem Boden dort – und trifft nur, wer auf dieser Höhe steht
    const level = A.hasHeights;
    for (const o of this.omens) {
      const before = o.t;
      o.t += dt;
      if (before >= o.at) continue;
      const oy = A.surfaceAt(o.x, o.z);
      if (o.t < o.at) {
        // das Mal glimmt: Funken steigen auf, immer dichter
        if (Math.random() < dt * (6 + 22 * (o.t / o.at))) {
          const a = Math.random() * 6.283,
            d = Math.sqrt(Math.random()) * o.r;
          g.parts.spawn(o.x + Math.cos(a) * d, oy + 0.05, o.z + Math.sin(a) * d, 0, rand(0.7, 1.9), 0, rand(0.25, 0.45), 0.045, FLAME[Math.floor(Math.random() * 3)], -0.5, 1);
        }
        continue;
      }
      // Ausbruch: trifft, wer jetzt darauf steht – auch die eigene Brut
      const dp = Math.hypot(g.x - o.x, g.z - o.z);
      if (!g.dead && dp < o.r + PLAYER_R * 0.5 && (!level || Math.abs(g.y - oy) < 1.2)) {
        const hp = g.hp;
        g.hurt(o.dmg, o.x, o.z);
        if (g.hp < hp && !g.dead) g.hell.addSear(METEOR_SEAR);
      }
      for (const e of g.enemies) {
        if (e.state === S_DYING || e.type === 'lord' || e.def.fly > 0) continue;
        if (Math.hypot(e.x - o.x, e.z - o.z) > o.r + e.def.radius || (level && Math.abs(e.y - oy) > 1.2)) continue;
        e.burn = BURN_TIME;
        g.damage(e, 5, 0, 0, e.x, e.y + e.def.h * 0.5, e.z, false, true);
      }
      for (let i = 0; i < 26; i++) {
        const a = Math.random() * 6.283,
          d = Math.sqrt(Math.random()) * o.r * 0.8;
        g.parts.spawn(o.x + Math.cos(a) * d, oy + 0.1, o.z + Math.sin(a) * d, Math.cos(a) * rand(0, 1.2), rand(3, 8), Math.sin(a) * rand(0, 1.2), rand(0.35, 0.75), 0.08, FLAME[i % 3], 6, 1);
      }
      g.addDecal(o.x, o.z, 1.7, [0.22, 0.09, 0.04]);
      g.shake = Math.min(2.5, g.shake + 0.9 / (1 + dp * 0.4));
      g.sfx.erupt();
    }
    this.omens = this.omens.filter((o) => o.t < o.at + OMEN_BURN);
  }

  /** Der Fürst fällt: seine Brut zerfällt mit ihm, seine Flüche verpuffen, die Gruft hält den Atem an. */
  falls(): void {
    const g = this.g;
    for (const o of g.enemies) {
      if (o.state === S_DYING || o.type === 'lord') continue;
      o.state = S_DYING;
      o.t = 0;
      o.flash = 1;
      g.parts.burst(o.x, o.y + o.def.fly + o.def.h * 0.5, o.z, 10, o.def.gore, 3, 0.7, 0.06, 2.4);
    }
    for (const s of g.shots.list) s.life = 0;
    for (const s of g.toad.globs) s.done = true;
    this.omens = this.omens.filter((o) => o.t >= o.at);
    g.settleArena();
    this.kills++;
    g.director.lordFell();
    g.notes.stage('GEFALLEN!', 2.6, { look: 'blood', col: BLOOD, over: this.name, sub: g.rules.last ? '' : 'DIE GRUFT ZÜRNT - IHRE BRUT WIRD STÄRKER', subCol: BLOOD });
    g.shake = 2.5;
    g.sfx.bossDie();
  }

  /** Todeskampf: er zerbirst in einer Reihe von Explosionen, dann fällt die Beute und ein Segen winkt. */
  dying(e: Enemy, dt: number): void {
    const g = this.g;
    const cy = e.y + e.def.fly + e.def.h * 0.5;
    if (e.t < e.dieT) {
      if (Math.random() < dt * 10) {
        const x = e.x + rand(-0.7, 0.7),
          y = cy + rand(-0.8, 0.8),
          z = e.z + rand(-0.7, 0.7);
        g.flashes.push({ x, y, z, radius: 6, col: Math.random() < 0.5 ? this.col : WHITE, t: 0, life: 0.25, ball: rand(0.35, 0.75) });
        g.parts.burst(x, y, z, 12, e.def.gore, 5, 0.7, 0.07, 2.5);
        g.gore.lord(e, x, y, z, false);
        g.shake = Math.min(2.5, g.shake + 0.35);
        g.sfx.kill(false);
      }
      return;
    }
    g.flashes.push({ x: e.x, y: cy, z: e.z, radius: 16, col: this.col, t: 0, life: 0.7, ball: 2.6 });
    g.parts.burst(e.x, cy, e.z, 120, this.col, 8, 1.2, 0.09, 3.5);
    g.parts.burst(e.x, cy, e.z, 40, WHITE, 5, 0.6, 0.06, 3);
    g.rings.push({ x: e.x, z: e.z, radius: 9, col: this.col, t: 0, life: 0.7, glow: 1.4 });
    g.addDecal(e.x, e.z, 2.6, this.ash || this.hell ? [0.2, 0.07, 0.03] : this.tech ? [0.03, 0.1, 0.07] : [0.12, 0.02, 0.05]);
    g.gore.lord(e, e.x, cy, e.z, true);
    g.flood.end();
    g.shake = 2.5;
    g.feel.blast(e.x, e.z, 1.6);
    g.screenFlash = Math.max(g.screenFlash, 0.3);
    g.sfx.explode();
    // Beute: fliegt dem Spieler zu, wo immer er steht
    this.bring('heart', e.x + 0.5, e.z);
    this.bring('heart', e.x - 0.5, e.z);
    if (g.rules.relic) g.rules.relic.trove(e.x, e.z + 0.5, true);
    else this.bring('core', e.x, e.z + 0.5, g.nextCore());
    // ... und ein erloschenes Lebenslicht entzündet sich neu – solange die Gruft noch welche hergibt
    if (g.lives < g.diff.lives && g.rules.loot.lifeStock > 0) {
      this.bring('life', e.x, e.z - 0.5);
      g.rules.loot.lifeStock--;
      g.rules.loot.lifeCool = LIFE_COOL;
    }
    g.boss = null;
    // (nach der letzten Welle nützt kein Segen mehr: dann gibt es Punkte, siehe ArenaRules.win)
    if (!g.rules.last) g.choiceT = 1.1;
  }

  /** Wie drop(), aber die Beute findet von selbst zum Spieler. */
  private bring(kind: PickupKind, x: number, z: number, core: CoreKind = 'split'): void {
    const g = this.g;
    g.pickups.push({ x, y: g.arena.groundAt(x, z) + 1, z, kind, core, t: 0, ttl: 12, orbit: false, homing: true });
  }

  /** Sein eigenes Leuchten und das seiner Glutsäulen. */
  lights(L: LightSet, time: number): void {
    const g = this.g;
    const A = g.arena;
    // der Fürst leuchtet aus sich heraus – beim Zaubern heller
    const lordE = g.boss;
    if (lordE && lordE.state !== S_DYING) {
      const k = (lordE.state === S_WINDUP ? 1.05 + 0.3 * Math.sin(time * 30) : 0.6) * (lordE.state === S_SPAWN ? Math.min(1, lordE.t / lordE.spawnT) : 1);
      const c = SHINE[this.kind];
      L.add(lordE.x, lordE.y + 1.5, lordE.z, 6.5, c[0] * k, c[1] * k, c[2] * k);
    }
    // Glutsäulen: das Mal glimmt, der Ausbruch leuchtet den Raum aus
    for (const o of this.omens) {
      const oy = A.hasHeights ? A.surfaceAt(o.x, o.z) : 0;
      if (o.t < o.at) {
        const k = 0.12 + 0.3 * (o.t / o.at);
        L.add(o.x, oy + 0.4, o.z, 2.2, k, 0.4 * k, 0.08 * k);
      } else {
        const k = (1 - (o.t - o.at) / OMEN_BURN) * 0.7;
        L.add(o.x, oy + 1, o.z, 4.5, k, 0.45 * k, 0.1 * k);
      }
    }
  }

  /** Die Glutsäulen: erst das Mal am Boden, dann der Ausbruch. */
  draw(r: Renderer, cam: Camera, time: number): void {
    const A = this.g.arena;
    for (const o of this.omens) {
      const fy = A.surfaceAt(o.x, o.z) + 0.03;
      if (o.t < o.at) {
        // das Mal: ein Ring zieht sich zusammen, die Fläche darin glimmt immer heller
        const k = o.t / o.at;
        const pulse = 0.65 + 0.35 * Math.sin(time * 28);
        r.add.ring(o.x, fy, o.z, o.r * (1.9 - 0.9 * k), 1, 0.45, 0.1, 0.35 + 0.45 * k);
        r.add.floorDisc(o.x, fy - 0.005, o.z, o.r, 1, 0.3, 0.05, (0.1 + 0.4 * k) * pulse);
      } else {
        // die Säule: außen rot glühend, innen fast weiß, sie fällt in sich zusammen
        // die Säule: drei gestufte Flammenzungen, unten breit und rot, oben schmal und hell; sie
        // flackert und fällt in sich zusammen. Direkt vor der Kamera gedämpft, sonst blendet sie.
        const k = (o.t - o.at) / OMEN_BURN;
        const a = (1 - k) * clamp(0.35 + 0.11 * Math.hypot(o.x - cam.x, o.z - cam.z), 0.35, 1);
        const h = 3.3 * (1 - k * k * 0.5) * (1 + 0.1 * Math.sin(time * 41 + o.x * 7 + o.z * 3));
        const w = o.r * (1 - 0.4 * k);
        const y0 = A.hasHeights ? fy : 0;
        r.add.beam(o.x, fy, o.z, o.x, y0 + h * 0.4, o.z, cam.x, cam.y, cam.z, w * 0.62, 1, 0.22, 0.04, a * 0.3);
        r.add.beam(o.x, fy, o.z, o.x, y0 + h * 0.72, o.z, cam.x, cam.y, cam.z, w * 0.38, 1, 0.38, 0.07, a * 0.32);
        r.add.beam(o.x, fy, o.z, o.x, y0 + h, o.z, cam.x, cam.y, cam.z, w * 0.16, 1, 0.66, 0.26, a * 0.45);
        r.add.floorDisc(o.x, fy, o.z, o.r * 1.1, 1, 0.42, 0.07, a * 0.4);
      }
    }
  }
}
