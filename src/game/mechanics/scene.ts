// Die Kulisse: was in der Arena lebt und sich regt, ohne mitzukämpfen. Requisiten (Wimpel,
// Schilder, Dampf und Frostnebel, Lichtschächte), Warnlichter, Lichterketten und das Leuchtfeuer;
// Eiskristalle, die klingen, wenn man sie streift, Lampen mit Wackelkontakt, die Funkbude; das
// Auge im Eis, die Pinguine, die Gestalt unter dem Eis und die Fußspuren des Spielers im Schnee.
//
// Wind und Böe (Game.windA, gust) teilt sie mit Unwetter, Schnee und Funkenflug; das Leuchtfeuer
// strahlt im Whiteout heller (snow.white), das Auge sieht unter dem Blutmond rot (Game.moon).
// Game ruft sie nur, wo die Arena eine Kulisse hat (A.hasScene) – bis auf init. brokenK braucht
// auch Game.draw für das Licht und das Bild der Lampen.
import type { Critter, Footstep } from '../entities';
import type { PropDef } from '../arena-def';
import { FOYER } from './foyer';
import { Gaffer } from './gaffer';
import { Newts } from './newts';
import { Orgel } from './orgel';
import { Yard } from './yard';
import type { Game } from '../game';
import type { Camera, Renderer, RGB } from '../../gfx/renderer';
import { clamp, damp, lerp, rand } from '../../core/util';
import { mix3, RIME, WHITE } from '../common';

const tmpL: [number, number, number] = [1, 1, 1];

/** Requisiten, die weiter weg sind, zeichnet die Arena nicht (außer denen, die man von weitem sehen soll) */
const PROP_FAR = 46;
/** Lichterketten und Dampf blenden mit dem Abstand aus */
const STRING_FAR = 34;
/** Wackelkontakt: brennt meist, zuckt, fällt für Augenblicke ganz aus */
export const brokenK = (t: number, ph: number): number => {
  if (Math.sin(t * 0.9 + ph) + Math.sin(t * 2.3 + ph * 1.7) > 1.35) return 0.04;
  return Math.sin(t * 37 + ph) * Math.sin(t * 13.7 + ph * 3) > 0.45 ? 0.25 : 1;
};
const LAMP_SPARK: RGB = [1, 0.75, 0.3];
/** Dampf aus einem Schornstein, Frostnebel über dem Eis */
const STEAM: RGB = [0.62, 0.68, 0.8],
  MIST: RGB = [0.4, 0.72, 0.85];
/** Wasser, das von Traufen und Brunnenrändern tropft */
const DRIP: RGB = [0.45, 0.72, 1];
/** das Polarlicht, das durch ein Loch in der Decke fällt */
const SHAFT: RGB = [0.35, 0.95, 0.75];
/** das Auge im Eis: ab hier blinzelt es, ab hier sieht es einen an */
const EYE_WAKE = 14,
  EYE_OPEN = 7.5;
const EYE_COL: RGB = [0.55, 0.9, 1],
  EYE_BLOOD: RGB = [1, 0.22, 0.16];
/** Pinguine: so nah lassen sie den Spieler heran, so schnell watscheln, flüchten und rutschen sie */
const CRITTER_SCARE = 2.7,
  CRITTER_WALK = 0.75,
  CRITTER_RUN = 2.1,
  CRITTER_SLIDE = 3.5;
const C_IDLE = 0,
  C_WALK = 1,
  C_FLEE = 2;
/** die Gestalt unter dem Eis: so viele Glieder, so weit auseinander – und so dick ist jedes */
const DEEP_GAP = 0.8;
const DEEP_BODY = [0.5, 0.85, 1.1, 1.25, 1.25, 1.12, 0.95, 0.76, 0.58, 0.42, 0.3];
/** Fußspuren im Schnee: Schrittlänge, Lebensdauer, Höchstzahl */
const STEP_LEN = 0.62,
  STEP_LIFE = 26,
  STEP_MAX = 44;
const STEP_COL: RGB = [0.3, 0.38, 0.52];

export class Scene {
  /** Getier: Pinguine, die herumwatscheln, rufen und Reißaus nehmen */
  critters: Critter[] = [];
  /** die Gestalt unter dem Eis: ihre Runde als Punktfolge (x, z, x, z ...), wo ihr Kopf gerade ist, Pause bis zum nächsten Ächzen */
  private deepPath: number[] = [];
  private deepS = 0;
  private deepCool = 6;
  /** Fußspuren des Spielers im Schnee */
  private steps: Footstep[] = [];
  private stepX = 0;
  private stepZ = 0;
  private stepSide = 1;
  /** Eiskristalle klingen, wenn man sie streift: Sperrzeit je Licht */
  private chimeCool = new Float32Array(0);
  /** das Auge im Eis: die Requisite, wie weit es offen ist (0..2) und ob es den Spieler schon einmal angesehen hat */
  private eyeProp: PropDef | null = null;
  eyeK = 0;
  private eyeSeen = false;
  /** Zeit bis zum nächsten Funkspruch aus der Funkbude */
  private radioT = 5;
  /** Raben und Ringe im Wasser (Klosterhof) */
  private readonly yard: Yard;
  private readonly newts: Newts;
  /** Was im Beinhaus nicht stillhält */
  private readonly gaffer: Gaffer;
  private readonly orgel: Orgel;

  constructor(private readonly g: Game) {
    this.yard = new Yard(g);
    this.newts = new Newts(g);
    this.gaffer = new Gaffer(g);
    this.orgel = new Orgel(g);
  }

  /** Stellt auf, was in der Arena lebt: Pinguine, die Gestalt unter dem Eis, das Auge. */
  init(): void {
    const g = this.g;
    const A = g.arena;
    const def = A.def;
    this.chimeCool = new Float32Array(A.lights.length);
    this.eyeProp = A.props.find((p) => p.role === 'eye') ?? null;
    this.yard.init();
    this.newts.init();
    this.gaffer.init();
    this.orgel.init();
    for (const c of def.critters ?? []) {
      for (let i = 0; i < c.count; i++) {
        // im Kreis um ihren Platz verteilt; wo kein Platz ist, rücken sie zusammen
        const a = (i / c.count) * 6.283 + c.x;
        let x = c.x + Math.cos(a) * c.roam * 0.4,
          z = c.z + Math.sin(a) * c.roam * 0.4;
        if (A.isSolid(x, z)) {
          x = c.x;
          z = c.z;
        }
        this.critters.push({ x, y: A.groundAt(x, z), z, hx: c.x, hz: c.z, roam: c.roam, a: a + 2, state: C_IDLE, t: 1 + i * 1.3, tx: x, tz: z, anim: 0, slide: false, call: 0, cool: 2 + i });
      }
    }
    // die Runde der Gestalt: eine geschlossene, weiche Kurve durch die Wegpunkte, in gleich langen Schritten
    const path = def.deep?.path ?? [];
    const n = path.length;
    if (n >= 3) {
      const raw: number[] = [];
      for (let i = 0; i < n; i++) {
        const p0 = path[(i + n - 1) % n],
          p1 = path[i],
          p2 = path[(i + 1) % n],
          p3 = path[(i + 2) % n];
        for (let q = 0; q < 24; q++) {
          const t = q / 24;
          for (let k = 0; k < 2; k++) raw.push(0.5 * (2 * p1[k] + (p2[k] - p0[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t * t + (3 * p1[k] - p0[k] - 3 * p2[k] + p3[k]) * t * t * t));
        }
      }
      const m = raw.length / 2;
      let x = raw[0],
        z = raw[1],
        left = 0;
      for (let i = 1; i <= m; i++) {
        const bx = raw[(i % m) * 2],
          bz = raw[(i % m) * 2 + 1];
        let d = Math.hypot(bx - x, bz - z);
        while (d >= 0.25 - left) {
          const f = (0.25 - left) / d;
          x += (bx - x) * f;
          z += (bz - z) * f;
          this.deepPath.push(x, z);
          d = Math.hypot(bx - x, bz - z);
          left = 0;
        }
        left += d;
        x = bx;
        z = bz;
      }
    }
  }

  /** Ort auf der Runde der Gestalt, s Zellen hinter dem Start (in tmpL: x, z) */
  private deepAt(s: number, out: [number, number, number]): void {
    const P = this.deepPath;
    const m = P.length / 2;
    const f = (((s / 0.25) % m) + m) % m;
    const i = Math.floor(f),
      j = (i + 1) % m,
      k = f - i;
    out[0] = lerp(P[i * 2], P[j * 2], k);
    out[1] = lerp(P[i * 2 + 1], P[j * 2 + 1], k);
  }

  update(dt: number): void {
    const g = this.g;
    const A = g.arena;
    // Eiskristalle klingen, wenn man sie streift – jeder in seinem Ton
    A.lights.forEach((l, i) => {
      if (l.sprite === 'shard') {
        if (this.chimeCool[i] > 0) this.chimeCool[i] -= dt;
        else if (!g.dead && (l.sx - g.x) ** 2 + (l.sz - g.z) ** 2 < 1.15 && Math.abs(l.sy - g.y) < 1.5) {
          this.chimeCool[i] = 2.5;
          g.sfx.chime(i);
          g.parts.burst(l.sx, l.sy + 0.5, l.sz, 7, RIME, 1.3, 0.6, 0.035, 1, 1);
        }
      } else if (l.mode === 'broken' && Math.random() < dt * 0.45) {
        // Wackelkontakt: ab und zu sprüht die Lampe Funken
        const d = Math.hypot(l.sx - g.x, l.sz - g.z);
        if (d < 22) {
          for (let k = 0; k < 6; k++) g.parts.spawn(l.x, l.y, l.z, rand(-1.2, 1.2), rand(-0.5, 1.6), rand(-1.2, 1.2), rand(0.3, 0.7), 0.03, LAMP_SPARK, 9, 1);
          g.sfx.spark(clamp(1 - d / 16, 0, 1));
        }
      }
    });
    // die Funkbude: Rauschen und Morsezeichen, wenn man in der Nähe ist
    this.radioT -= dt;
    if (this.radioT <= 0) {
      this.radioT = rand(7, 15);
      for (const p of A.props) {
        if (p.sound === 'radio') g.sfx.radio(clamp(1.1 - Math.hypot(p.x - g.x, p.z - g.z) / 11, 0, 1));
      }
    }
    // das Auge im Eis: blinzelt, wenn man näher kommt – und sieht einen an; unter dem Blutmond ist es weit offen
    const eye = this.eyeProp;
    if (eye) {
      const d = Math.hypot(eye.x - g.x, eye.z - g.z);
      const want = g.moon > 0.5 || d < EYE_OPEN ? 2 : d < EYE_WAKE ? 1 : 0;
      this.eyeK = damp(this.eyeK, want, want > this.eyeK ? 2.2 : 0.9, dt);
      if (!this.eyeSeen && this.eyeK > 1.5 && d < EYE_WAKE && !g.dead) {
        this.eyeSeen = true;
        g.sfx.eyeOpen();
        g.notes.shout('ES SIEHT DICH AN', RIME, 1.8);
      }
    }
    if (this.critters.length) this.updateCritters(dt);
    this.yard.update(dt);
    this.newts.update(dt);
    this.gaffer.update(dt);
    this.orgel.update(dt);
    // unter dem Eis des Sees zieht etwas seine Runden: kommt es nah, ächzt das Eis – direkt darüber stiebt der Reif
    if (this.deepPath.length) {
      this.deepS += (A.def.deep?.speed ?? 1.5) * dt;
      this.deepCool -= dt;
      this.deepAt(this.deepS, tmpL);
      const d = Math.hypot(tmpL[0] - g.x, tmpL[1] - g.z);
      if (this.deepCool <= 0 && d < 10 && !g.dead) {
        this.deepCool = rand(15, 24);
        g.sfx.iceGroan(clamp(1.25 - d / 10, 0.3, 1));
        if (d < 4.5) g.shake = Math.min(1.2, g.shake + 0.25);
      }
      if (d < 2.4 && A.onIce(g.x, g.z) && Math.random() < dt * 14) {
        const a = Math.random() * 6.283;
        g.parts.spawn(g.x + Math.cos(a) * 0.5, g.y + 0.03, g.z + Math.sin(a) * 0.5, rand(-0.3, 0.3), rand(0.3, 0.9), rand(-0.3, 0.3), rand(0.3, 0.6), 0.035, RIME, 2.5, 0.6);
      }
    }
    // Fußspuren: unter freiem Himmel liegt Schnee, darin bleibt jeder Schritt eine Weile stehen
    for (const f of this.steps) f.t += dt;
    if (this.steps.length && this.steps[0].t > STEP_LIFE) this.steps.shift();
    if (A.hasSnow) {
      const sx = g.x - this.stepX,
        sz = g.z - this.stepZ;
      const d = Math.hypot(sx, sz);
      // im Sprung, im Fall und nach einem Satz durch die Luft bleibt keine Spur
      if (d > 1.6 || g.dead || g.vy !== 0 || g.dash.t > 0) {
        this.stepX = g.x;
        this.stepZ = g.z;
      } else if (d >= STEP_LEN) {
        this.stepX = g.x;
        this.stepZ = g.z;
        this.stepSide = -this.stepSide;
        const a = Math.atan2(sz, sx);
        const x = g.x - Math.sin(a) * 0.11 * this.stepSide,
          z = g.z + Math.cos(a) * 0.11 * this.stepSide;
        if (A.openSky(x, z) && !A.onIce(x, z)) {
          const y = A.levelAt(x, z, 0.16);
          if (!Number.isNaN(y)) {
            if (this.steps.length >= STEP_MAX) this.steps.shift();
            this.steps.push({ x, y, z, rot: a + Math.PI / 2, t: 0 });
          }
        }
      }
    }
  }

  /** Pinguine: stehen herum, watscheln ein paar Schritte, rufen – und nehmen Reißaus, wenn ihnen jemand zu nahe kommt. */
  private updateCritters(dt: number): void {
    const g = this.g;
    const A = g.arena;
    for (const c of this.critters) {
      const dx = c.x - g.x,
        dz = c.z - g.z;
      const d = Math.hypot(dx, dz);
      // weit weg steht für sie die Zeit still
      if (d > 42) continue;
      c.cool = Math.max(0, c.cool - dt);
      c.call = Math.max(0, c.call - dt);
      // wer kommt da? der Spieler – oder die Brut
      let fx = 0,
        fz = 0,
        scare = false;
      if (!g.dead && d < CRITTER_SCARE) {
        fx = dx / (d || 1);
        fz = dz / (d || 1);
        scare = true;
      } else {
        for (const e of g.enemies) {
          const ex = c.x - e.x,
            ez = c.z - e.z;
          const ed = ex * ex + ez * ez;
          if (ed > 3) continue;
          const q = Math.sqrt(ed) || 1;
          fx = ex / q;
          fz = ez / q;
          scare = true;
          break;
        }
      }
      if (scare && c.state !== C_FLEE) {
        c.state = C_FLEE;
        c.t = rand(1.4, 2.2);
        if (c.cool <= 0) {
          c.cool = rand(3, 5);
          g.sfx.squawk(clamp(1.2 - d / 14, 0, 1));
        }
      }
      if (c.state === C_FLEE) {
        if (scare) {
          // weg von der Gefahr – aber wer sich zu weit vom Trupp entfernt hat, biegt dorthin ab
          const hx = c.hx - c.x,
            hz = c.hz - c.z;
          const hd = Math.hypot(hx, hz) || 1;
          const pull = hd > c.roam * 1.7 ? 0.9 : 0;
          c.a = Math.atan2(fz + (hz / hd) * pull, fx + (hx / hd) * pull);
          c.t = Math.max(c.t, 0.6);
        }
        // auf blankem Eis wirft er sich auf den Bauch und rutscht
        c.slide = A.onIce(c.x, c.z);
        const sp = (c.slide ? CRITTER_SLIDE : CRITTER_RUN) * dt;
        if (A.moveStep(c, Math.cos(c.a) * sp, Math.sin(c.a) * sp, 0.2)) c.a += rand(1.2, 2.2) * (Math.random() < 0.5 ? -1 : 1);
        c.anim += dt * 10;
        if (c.slide && Math.random() < dt * 16) g.parts.spawn(c.x, c.y + 0.04, c.z, rand(-0.4, 0.4), rand(0.2, 0.7), rand(-0.4, 0.4), rand(0.2, 0.4), 0.03, WHITE, 3, 0.4);
        c.t -= dt;
        if (c.t <= 0) {
          c.state = C_IDLE;
          c.t = rand(0.8, 1.8);
          c.slide = false;
        }
      } else if (c.state === C_WALK) {
        const tx = c.tx - c.x,
          tz = c.tz - c.z;
        const td = Math.hypot(tx, tz);
        c.t -= dt;
        if (td < 0.15 || c.t <= 0) {
          c.state = C_IDLE;
          c.t = rand(1.5, 5);
        } else {
          c.a = Math.atan2(tz, tx);
          if (A.moveStep(c, (tx / td) * CRITTER_WALK * dt, (tz / td) * CRITTER_WALK * dt, 0.2)) c.t = 0;
          c.anim += dt * 5;
        }
      } else {
        c.t -= dt;
        if (c.t <= 0) {
          // weiter: ein paar Schritte, immer in der Nähe des Trupps
          const a = Math.random() * 6.283,
            r = Math.sqrt(Math.random()) * c.roam;
          const tx = c.hx + Math.cos(a) * r,
            tz = c.hz + Math.sin(a) * r;
          if (!A.isSolid(tx, tz) && A.reachable(tx, tz) && Math.abs(A.groundAt(tx, tz) - c.y) < 0.6) {
            c.tx = tx;
            c.tz = tz;
            c.state = C_WALK;
            c.t = 7;
          } else c.t = 0.5;
          // ... oder er reckt den Hals und ruft
          if (Math.random() < 0.16 && c.cool <= 0 && d < 18) {
            c.state = C_IDLE;
            c.t = 1.2;
            c.call = 0.7;
            c.cool = rand(6, 11);
            g.sfx.squawk(clamp(0.85 - d / 22, 0, 0.6));
          }
        }
      }
      c.y = A.groundAt(c.x, c.z);
    }
  }

  /** Lichter der Kulisse: das Leuchtfeuer streicht über das Gelände, das Auge glimmt, unter dem Eis schimmert es. */
  lights(r: Renderer, cam: Camera, time: number): void {
    const g = this.g;
    const A = g.arena;
    const L = r.lights;
    const dk = g.dark;
    const b = A.def.beacon;
    if (b && Math.hypot(b.x - cam.x, b.z - cam.z) < b.reach + 16) {
      const a = time * b.speed * 6.283;
      const k = 0.55 * (1 - 0.5 * dk);
      for (const s of [1, -1]) L.add(b.x + Math.cos(a) * 9 * s, b.y - 5.5, b.z + Math.sin(a) * 9 * s, 10, b.col[0] * k, b.col[1] * k, b.col[2] * k);
    }
    const eye = this.eyeProp;
    if (eye && this.eyeK > 0.3 && Math.hypot(eye.x - cam.x, eye.z - cam.z) < 26) {
      const c = g.moon > 0.5 ? EYE_BLOOD : EYE_COL;
      const k = 0.4 * this.eyeK * (0.85 + 0.15 * Math.sin(time * 2.3));
      L.add(eye.x, eye.y + 1.2, eye.z + 0.9, 6.5, c[0] * k, c[1] * k, c[2] * k);
    }
    if (this.deepPath.length) {
      this.deepAt(this.deepS - DEEP_GAP * 2, tmpL);
      if (Math.hypot(tmpL[0] - cam.x, tmpL[1] - cam.z) < 24) L.add(tmpL[0], 0.3, tmpL[1], 4.2, 0.06, 0.42, 0.46);
    }
  }

  /**
   * Die Kulisse: Requisiten (Wimpel, Schilder, Eiszapfen ...), Lichterketten, das Leuchtfeuer, Pinguine,
   * die Gestalt unter dem Eis und die Fußspuren des Spielers.
   */
  draw(r: Renderer, cam: Camera, time: number, rx: number, rz: number): void {
    const g = this.g;
    const A = g.arena;
    const L = r.lights;
    const dk = g.dark;
    const gust = A.hasSnow || A.hasEmbers || A.def.watch ? g.gust : 0.3;
    const wx = Math.cos(g.windA),
      wz = Math.sin(g.windA);
    for (const p of A.props) {
      const dx = p.x - cam.x,
        dz = p.z - cam.z;
      const d2 = dx * dx + dz * dz;
      if ((!p.far && d2 > PROP_FAR * PROP_FAR) || (p.role && FOYER.has(p.role))) continue;
      const near = d2 < STRING_FAR * STRING_FAR ? clamp((STRING_FAR - Math.sqrt(d2)) / 6, 0, 1) : 0;
      if (p.role === 'shaft') {
        // Lichtschacht: das Polarlicht fällt durch das Loch in der Decke
        // (in der Hölle: eine Säule aus Feuerschein, die über dem Altar in die schwarze Sonne steigt)
        const base = p.tint ?? SHAFT;
        const c = g.moon > 0.004 ? mix3(base, EYE_BLOOD, g.moon) : base;
        const k = (0.8 + 0.2 * Math.sin(time * 0.7)) * (1 - 0.5 * dk) * (p.glow ?? 1);
        const hh = p.h ?? 4;
        // (steht nach dem Sieg das Tor auf dem Altar, beginnt sie erst über ihm)
        const y0 = g.rules.won && Math.hypot(p.x - g.altar.x, p.z - g.altar.z) < 1 ? p.y + 3.4 : p.y;
        r.add.beam(p.x, y0, p.z, p.x, p.y + hh, p.z, cam.x, cam.y, cam.z, p.w, c[0], c[1], c[2], 0.05 * k);
        if (p.tint) {
          // die Säule der Hölle steht gerade: zur Mitte hin heller
          r.add.beam(p.x, y0, p.z, p.x, p.y + hh, p.z, cam.x, cam.y, cam.z, p.w * 0.56, c[0], c[1], c[2], 0.045 * k);
          r.add.beam(p.x, y0, p.z, p.x, p.y + hh, p.z, cam.x, cam.y, cam.z, p.w * 0.24, c[0], c[1], c[2], 0.06 * k);
        } else r.add.beam(p.x + 0.3, p.y, p.z - 0.2, p.x + 0.3, p.y + hh, p.z - 0.2, cam.x, cam.y, cam.z, p.w * 0.55, c[0], c[1], c[2], 0.05 * k);
        r.add.floorDisc(p.x, p.y + 0.02, p.z, p.w * 1.15, c[0], c[1], c[2], 0.1 * k);
        continue;
      }
      if (p.role === 'beam' && p.to) {
        // der Lichtkegel des Projektors: schmal an der Linse, weit an der Leinwand – er flackert mit dem Film
        const c = p.tint ?? WHITE;
        const k = (p.glow ?? 1) * (0.86 + 0.14 * Math.sin(time * 23) * Math.sin(time * 7.1)) * (1 - g.rules.outage);
        const n = 18;
        for (let i = 0; i < n; i++) {
          const a = i / n,
            b = (i + 1) / n;
          r.add.beam(lerp(p.x, p.to[0], a), lerp(p.y, p.to[1], a), lerp(p.z, p.to[2], a), lerp(p.x, p.to[0], b), lerp(p.y, p.to[1], b), lerp(p.z, p.to[2], b), cam.x, cam.y, cam.z, 0.06 + p.w * (a + b) * 0.5, c[0], c[1], c[2], 0.06 * k * (1 - 0.55 * a));
        }
        continue;
      }
      if (p.emit === 'fume') {
        // Schwefeldampf: dunkle Schwaden über einem Schlund, in dem es glimmt
        if (near > 0) {
          const fy = A.surfaceAt(p.x, p.z);
          for (let i = 0; i < 5; i++) {
            const t = (time * 0.3 + i / 5 + p.x * 0.37) % 1;
            const fade = Math.min(1, t * 5) * (1 - t) * near;
            const dr = t * t * 2.4 * (0.4 + gust);
            r.shadows.disc(rx, rz, p.x + wx * dr + Math.sin(time * 1.1 + i * 2.1 + p.z) * 0.1, fy + 0.25 + t * 2.4, p.z + wz * dr, 0.22 + 0.6 * t, 0, 0, 0, 0.36 * fade);
          }
          r.add.floorDisc(p.x, fy + 0.03, p.z, 0.6, 1, 0.34, 0.06, 0.2 * near * (0.8 + 0.2 * Math.sin(time * 3.1 + p.x)));
        }
        continue;
      }
      if (p.emit === 'drip') {
        // ein Tropfen löst sich, fällt und zieht unten einen Ring (`rate` = Tropfen je Sekunde)
        if (near > 0) {
          const fy = A.surfaceAt(p.x, p.z);
          const t = time * (p.rate ?? 0.6) + (p.phase ?? 0);
          const age = (t - Math.floor(t)) / (p.rate ?? 0.6);
          const fall = Math.sqrt((2 * (p.y - fy)) / 7);
          const y = p.y - 3.5 * age * age;
          if (age < fall) r.add.beam(p.x, y + 0.03 + age * 0.12, p.z, p.x, y, p.z, cam.x, cam.y, cam.z, 0.016, DRIP[0], DRIP[1], DRIP[2], 0.9 * near);
          else if (age - fall < 0.7) {
            const k = (age - fall) / 0.7;
            r.add.ring(p.x, fy + 0.02, p.z, 0.05 + 0.34 * k, DRIP[0], DRIP[1], DRIP[2], 0.55 * (1 - k) * near);
          }
        }
        continue;
      }
      if (p.emit && near > 0) {
        // Dampf und Frostnebel: weiche Schwaden, die aufsteigen und verwehen
        const steam = p.emit === 'steam';
        const c = steam ? STEAM : MIST;
        const n = steam ? 6 : 4;
        for (let i = 0; i < n; i++) {
          const t = (time * (steam ? 0.42 : 0.2) + i / n + p.x * 0.37) % 1;
          const fade = Math.min(1, t * 5) * (1 - t) * near * (1 - 0.6 * dk);
          const wob = Math.sin(time * 1.3 + i * 2.1 + p.z);
          if (steam) {
            const dr = t * t * 1.8 * (0.4 + gust);
            r.add.disc(rx, rz, p.x + wx * dr + wob * 0.08, p.y + t * 1.7, p.z + wz * dr, 0.12 + 0.42 * t, c[0], c[1], c[2], 0.2 * fade);
          } else r.add.disc(rx, rz, p.x + Math.cos(i * 2.4 + p.x) * 0.5 + wob * 0.15, p.y + 0.1 + t * 0.7, p.z + Math.sin(i * 2.4 + p.x) * 0.5, 0.35 + 0.35 * t, c[0], c[1], c[2], 0.09 * fade);
        }
      }
      if (!p.sprite) continue;
      let name = p.sprite;
      let glow = p.glow ?? 0;
      if (p.role === 'eye') {
        // das Auge im Eis: zu, halb offen, offen – unter dem Blutmond rot
        name += (this.eyeK < 0.5 ? 0 : this.eyeK < 1.5 ? 1 : 2) + (g.moon > 0.5 ? 'r' : '');
        glow *= 0.3 + 0.35 * this.eyeK + 0.06 * Math.sin(time * 2.3);
      } else if (p.frames) {
        const rate = (p.rate ?? 4) * (p.wind ? 0.45 + 1.5 * gust : 1);
        name += Math.floor(time * rate + (p.phase ?? 0)) % p.frames;
      }
      let rect = r.rects[name];
      if (!rect) continue;
      // Stromausfall im Turm: was von selbst leuchtet, ist aus
      let tint = p.tint ?? WHITE;
      if (p.glow && g.rules.outage > 0.01) {
        const on = 1 - 0.88 * g.rules.outage;
        glow *= on;
        tint = [tint[0] * on, tint[1] * on, tint[2] * on];
      }
      const hh = p.h ?? (p.w * rect.h) / rect.w;
      const y0 = p.hang ? p.y - hh : p.y;
      if (p.flat) {
        L.sample(p.x, p.y + 0.2, p.z, tmpL, 0.3);
        if (p.h === undefined || p.h === p.w) r.decals.floorQuad(rect, p.x, p.y, p.z, p.w, p.rot ?? 0, tmpL, tint, 1, glow);
        else {
          // länger als breit: eine Schleifspur
          const c = Math.cos(p.rot ?? 0) * 0.5,
            s = Math.sin(p.rot ?? 0) * 0.5;
          const [ax, az, bx, bz] = [c * p.w, s * p.w, -s * p.h, c * p.h];
          r.decals.quad(rect, [p.x - ax - bx, p.y, p.z - az - bz], [p.x + ax - bx, p.y, p.z + az - bz], [p.x + ax + bx, p.y, p.z + az + bz], [p.x - ax + bx, p.y, p.z - az + bz], 0, 0, rect.w, rect.h, tmpL, tint, glow);
        }
      } else if (p.face) {
        const [fx, fz] = p.face;
        // die Vorderseite zeigt nach (-fz, fx); wer dahinter steht, sieht die Rückseite – ungespiegelt, wenn es eine gibt
        const behind = dx * fz - dz * fx < 0;
        let s = 0.5 * p.w;
        if (behind && p.back) {
          rect = r.rects[p.back] ?? rect;
          s = -s;
        }
        const e = behind ? -0.4 : 0.4;
        L.sample(p.x - fz * e, y0 + hh * 0.5, p.z + fx * e, tmpL, 0.3);
        r.world.wallQuad(rect, p.x - fx * s, p.z - fz * s, p.x + fx * s, p.z + fz * s, y0, y0 + hh, 0, 0, rect.w, rect.h, tmpL, tint, glow);
      } else {
        L.sample(p.x, y0 + hh * 0.5, p.z, tmpL, 0.3);
        r.world.billboard(rect, rx, rz, p.x, y0, p.z, p.w, hh, tmpL, tint, 1, 0, glow);
      }
    }

    // ---- Warnlichter: ein Hof um die Lampe, der mit ihr an- und abschwillt
    for (const l of A.lights) {
      if (l.mode !== 'blink') continue;
      const d = Math.hypot(l.x - cam.x, l.z - cam.z);
      if (d > 60) continue;
      const s = 0.5 + 0.5 * Math.sin(time * 2.1 + l.phase);
      const k = s * s * s * (1 - 0.6 * dk);
      r.add.disc(rx, rz, l.x, l.y, l.z, 0.16 + 0.3 * k, l.col[0], l.col[1], l.col[2], 0.5 * k);
    }

    // ---- Lichterketten: sie hängen durch und schaukeln im Wind; jede Birne hat ihren Hof
    for (const s of A.strings) {
      const d = Math.hypot((s.ax + s.bx) * 0.5 - cam.x, (s.az + s.bz) * 0.5 - cam.z);
      if (d > STRING_FAR + 8) continue;
      const fade = clamp((STRING_FAR + 8 - d) / 6, 0, 1) * (1 - 0.85 * dk);
      const sway = 0.05 + 0.12 * gust;
      let px = s.ax,
        py = s.ay,
        pz = s.az;
      for (let i = 0; i <= s.bulbs; i++) {
        // die Birnen sitzen zwischen den Enden; das Kabel läuft von Birne zu Birne
        const t = i < s.bulbs ? (i + 0.5) / s.bulbs : 1;
        const hang = 4 * t * (1 - t);
        const sw = Math.sin(time * 1.1 + s.ax + t * 2.5) * sway * hang;
        const x = lerp(s.ax, s.bx, t) + wz * sw,
          y = lerp(s.ay, s.by, t) - s.sag * hang,
          z = lerp(s.az, s.bz, t) - wx * sw;
        r.shadows.beam(px, py, pz, x, y, z, cam.x, cam.y, cam.z, 0.012, 0, 0, 0, 0.5);
        px = x;
        py = y;
        pz = z;
        if (i === s.bulbs) break;
        const c = s.cols[i % s.cols.length];
        const k = (0.75 + 0.25 * Math.sin(time * 2.7 + i * 1.9 + s.bx)) * fade;
        r.add.disc(rx, rz, x, y - 0.06, z, 0.085, c[0], c[1], c[2], k);
        r.add.disc(rx, rz, x, y - 0.06, z, 0.36, c[0], c[1], c[2], 0.22 * k);
      }
    }

    // ---- das Leuchtfeuer: zwei Lichtkegel kreisen um das Lampenhaus
    const b = A.def.beacon;
    if (b && Math.hypot(b.x - cam.x, b.z - cam.z) < 76) {
      const a = time * b.speed * 6.283;
      const k = (1 - 0.4 * dk) * (1 + 0.5 * g.snow.white);
      r.add.disc(rx, rz, b.x, b.y, b.z, 2.6, b.col[0], b.col[1], b.col[2], 0.3 * k);
      r.add.disc(rx, rz, b.x, b.y, b.z, 1.1, b.col[0], b.col[1], b.col[2], 0.55 * k);
      const N = 8;
      for (const s of [1, -1]) {
        const ux = Math.cos(a) * s,
          uz = Math.sin(a) * s;
        for (let i = 0; i < N; i++) {
          const t0 = i / N,
            t1 = (i + 1) / N;
          const d0 = 0.9 + (b.reach - 0.9) * t0,
            d1 = 0.9 + (b.reach - 0.9) * t1;
          r.add.beam(b.x + ux * d0, b.y - 2.6 * t0, b.z + uz * d0, b.x + ux * d1, b.y - 2.6 * t1, b.z + uz * d1, cam.x, cam.y, cam.z, 0.3 + 1.7 * (t0 + t1) * 0.5, b.col[0], b.col[1], b.col[2], 0.3 * (1 - t0) * (1 - 0.6 * t0) * k);
        }
      }
    }

    // ---- Pinguine
    for (const c of this.critters) {
      if ((c.x - cam.x) ** 2 + (c.z - cam.z) ** 2 > PROP_FAR * PROP_FAR) continue;
      let name = 'ping0',
        w = 0.5,
        hh = 0.66;
      if (c.state === C_FLEE && c.slide) {
        name = 'ping4';
        w = 0.75;
        hh = 0.375;
      } else if (c.state !== C_IDLE) name = 'ping' + (1 + (Math.floor(c.anim) & 1));
      else if (c.call > 0) name = 'ping3';
      L.sample(c.x, c.y + 0.3, c.z, tmpL, 0.3);
      r.world.billboard(r.rects[name], rx, rz, c.x, c.y, c.z, w, hh, tmpL, WHITE, 1, 0, 0, Math.cos(c.a) * rx + Math.sin(c.a) * rz < 0);
      r.shadows.floorDisc(c.x, c.y + 0.012, c.z, c.slide ? 0.3 : 0.2, 0, 0, 0, 0.35);
    }

    this.yard.draw(r, cam, time, rx, rz);
    this.newts.draw(r, cam, time, rx, rz);
    this.gaffer.draw(r, cam, rx, rz);
    this.orgel.draw(r, cam, time, rx, rz);

    // ---- die Gestalt unter dem Eis: ein langer Schatten, der sich windet – an seinen Flanken schimmern Lichter
    if (this.deepPath.length) {
      this.deepAt(this.deepS, tmpL);
      if (Math.hypot(tmpL[0] - cam.x, tmpL[1] - cam.z) < 44) {
        for (let i = 0; i < DEEP_BODY.length; i++) {
          const s = this.deepS - i * DEEP_GAP;
          this.deepAt(s + 0.3, tmpL);
          const ax = tmpL[0],
            az = tmpL[1];
          this.deepAt(s, tmpL);
          // quer zur Bahn schlängelt sie sich
          const tx = ax - tmpL[0],
            tz = az - tmpL[1];
          const tl = Math.hypot(tx, tz) || 1;
          const wig = Math.sin(time * 1.5 - i * 0.75) * 0.32 * (i / DEEP_BODY.length);
          const x = tmpL[0] - (tz / tl) * wig,
            z = tmpL[1] + (tx / tl) * wig;
          if (!A.onIce(x, z)) continue;
          const fy = A.groundAt(x, z);
          r.shadows.floorDisc(x, fy + 0.007, z, DEEP_BODY[i], 0, 0, 0, 0.72);
          const glim = 0.6 + 0.4 * Math.sin(time * 2.6 - i * 0.9);
          if (i === 0) {
            // die Augen
            for (const e of [-1, 1]) {
              const ex = x - (tz / tl) * 0.22 * e + (tx / tl) * 0.15,
                ez = z + (tx / tl) * 0.22 * e + (tz / tl) * 0.15;
              r.add.floorDisc(ex, fy + 0.012, ez, 0.09, 0.6, 1, 0.9, 0.9);
              r.add.floorDisc(ex, fy + 0.012, ez, 0.3, 0.2, 0.9, 0.8, 0.2);
            }
          } else if (i % 2 === 0) {
            for (const e of [-1, 1]) {
              const ex = x - (tz / tl) * DEEP_BODY[i] * 0.6 * e,
                ez = z + (tx / tl) * DEEP_BODY[i] * 0.6 * e;
              r.add.floorDisc(ex, fy + 0.012, ez, 0.13, 0.2, 0.95, 0.85, 0.8 * glim);
              r.add.floorDisc(ex, fy + 0.012, ez, 0.34, 0.1, 0.7, 0.7, 0.14 * glim);
            }
          }
        }
      }
    }

    // ---- Fußspuren
    if (this.steps.length) {
      const rect = r.rects.tritt;
      for (const f of this.steps) {
        const a = Math.min(1, f.t * 6) * clamp((STEP_LIFE - f.t) / 6, 0, 1) * 0.55;
        L.sample(f.x, f.y + 0.1, f.z, tmpL);
        r.decals.floorQuad(rect, f.x, f.y + 0.011, f.z, 0.32, f.rot, tmpL, STEP_COL, a, 0);
      }
    }
  }
}
