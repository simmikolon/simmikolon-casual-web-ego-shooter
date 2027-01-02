// Der Autopilot (?bot): spielt für Tests und Bildschirmfotos (main.ts), im Rauchtest und in den Balance-Läufen (?sim).
// Er liest das Spiel und liefert dieselbe Eingabe wie ein Mensch (controls); was er kann, steht in skill.
import { STEP_UP } from './game/arena';
import { KALIBER, WAFFEN, type WaffenId } from './game/data/arsenal';
import type { Controls, Enemy } from './game/entities';
import type { Game } from './game/game';
import { METEOR_R } from './game/mechanics/hell';
import { WAIL } from './game/ai/banshee';
import { angDiff, clamp } from './core/util';

export class Bot {
  /** wie gut er ist: Drehung (rad/s), Zittern beim Zielen, und was er überhaupt benutzt (?sim stellt es ein) */
  skill = { turn: 6, noise: 0, cores: true, alt: true, dash: true, ram: true };
  /** Fluchtprobe: wohin er gerade rennt (siehe flee) */
  fleeGoal: { x: number; z: number } | null = null;
  private noise = 0;
  private noiseT = 0;
  /** so lange (s) hält er die zweite Taste schon */
  private haltT = 0;
  private hielt = false;
  // Wegfeld zu seinem Ziel (um Glut und Fallgitter herum); gilt, solange Ziel, Arena und Gitter dieselben bleiben
  private field: Int16Array | null = null;
  private goal = '';
  private readonly dir = { x: 0, z: 0 };

  /** Richtung (Welt, normiert) zum Ziel – in Arenen mit Glut, Treppen, Türen oder Fallgittern auf dem Fußweg dorthin. */
  private path(g: Game, gx: number, gz: number): void {
    const A = g.arena;
    // (über die Stufe am Tor führt kein Fußweg der Karte: das letzte Stück geht er geradeaus)
    const up = A.decks.length > 0 && Math.hypot(gx - g.x, gz - g.z) < 3;
    if (up || (!A.hasPit && !A.hasHeights && A.gates.length === 0 && A.doors.length === 0)) {
      const l = Math.hypot(gx - g.x, gz - g.z) || 1;
      this.dir.x = (gx - g.x) / l;
      this.dir.z = (gz - g.z) / l;
      return;
    }
    const key = A.def.id + ':' + Math.floor(gx) + ':' + Math.floor(gz) + ':' + A.gateRev;
    if (!this.field || this.field.length !== A.w * A.h) {
      this.field = new Int16Array(A.w * A.h);
      this.goal = '';
    }
    if (key !== this.goal) {
      A.fillField(this.field, gx, gz, true);
      this.goal = key;
    }
    A.fieldDir(this.field, g.x, g.z, this.dir, true);
  }

  /** Der Bot läuft nicht freiwillig in die Glut: er probiert Ausweichrichtungen, sonst bleibt er stehen. */
  private safe(g: Game, c: Controls): Controls {
    const A = g.arena;
    // ... und wer vor dem Funkensturm der Hölle unter Dach steht, tritt nicht hinaus ins Freie
    const front = (g.hell.left > 0 || (g.hell.dueIn > 0 && g.hell.dueIn < 2)) && !A.openSky(g.x, g.z);
    if (!A.hasPit && !front) return c;
    const fx = Math.cos(g.yaw + c.turn),
      fz = Math.sin(g.yaw + c.turn);
    const bad = (x: number, z: number): boolean => A.inPit(x, z) || (front && A.openSky(x, z));
    if (A.inPit(g.x, g.z)) {
      // nichts wie raus: zum nächsten festen Boden
      // (eine Klippe, die er nicht hinaufkommt, zählt nicht – dafür sucht er dort weiter)
      const step = g.y + STEP_UP;
      for (let d = 0.6; d < (A.hasHeights ? 8 : 4); d += 0.6) {
        for (let k = 0; k < 8; k++) {
          const dx = Math.cos((k * Math.PI) / 4),
            dz = Math.sin((k * Math.PI) / 4);
          const x = g.x + dx * d,
            z = g.z + dz * d;
          if (A.inPit(x, z) || A.isSolid(x, z)) continue;
          if (A.hasHeights && A.groundAt(x, z) > step) continue;
          return { ...c, mx: -dx * fz + dz * fx, mz: dx * fx + dz * fz };
        }
      }
      return c;
    }
    const into = (mx: number, mz: number): boolean => {
      const l = Math.hypot(mx, mz) || 1;
      const wx = (fx * mz - fz * mx) / l,
        wz = (fz * mz + fx * mx) / l;
      return bad(g.x + wx * 0.45, g.z + wz * 0.45) || bad(g.x + wx * 0.9, g.z + wz * 0.9);
    };
    if (!into(c.mx, c.mz)) return c;
    for (const [mx, mz] of [
      [-c.mx, c.mz],
      [c.mx, 0],
      [-c.mx, 0],
      [0, c.mz],
      [c.mx, -c.mz],
    ]) {
      if ((mx !== 0 || mz !== 0) && !into(mx, mz)) return { ...c, mx, mz };
    }
    return { ...c, mx: 0, mz: 0 };
  }

  /**
   * Rammen: die Richtung, in der ein Schub am meisten erwischt – oder null, wenn es sich nicht lohnt. Angeschlagen wagt er es nur,
   * wenn er damit durch die Menge hindurchkommt, und nie dorthin, wo schon die Nächsten warten.
   */
  private charge(g: Game): { x: number; z: number } | null {
    const near = g.enemies.filter((e) => e.state !== 4 && e.state !== 0 && Math.hypot(e.x - g.x, e.z - g.z) < 3.9 && Math.abs(e.y - g.y) < 0.9);
    // (mit einer Ladung in Reserve lohnt sich schon weniger)
    const need = g.hp < g.maxHp * 0.35 ? 3 : g.dash.charges > 1 ? 1.4 : 1.9;
    if (near.length < need) return null;
    let best: { x: number; z: number } | null = null,
      most = need - 0.01;
    for (const e of near) {
      const d = Math.hypot(e.x - g.x, e.z - g.z);
      if (d < 0.3 || !g.arena.los(g.x, g.z, e.x, e.z, g.arena.shot)) continue;
      const x = (e.x - g.x) / d,
        z = (e.z - g.z) / d;
      let sum = 0,
        wait = 0;
      for (const o of near) {
        const ox = o.x - g.x,
          oz = o.z - g.z;
        const t = ox * x + oz * z;
        if (t > 0 && t < 3.4 && Math.abs(ox * z - oz * x) < o.def.radius + 0.5) sum += o.type === 'lord' ? 0 : o.def.knock < 1 ? 0.3 : o.def.minor ? 0.5 : o.hp <= 4 ? 1 : 0.7;
        else if (Math.hypot(ox - x * 3.3, oz - z * 3.3) < 1.7) wait++;
      }
      if (wait < 3 && sum > most) {
        most = sum;
        best = { x, z };
      }
    }
    return best;
  }

  /** Gnadenstoß: der Nächste, der taumelt und zu dem der Weg frei ist (nur, wenn der Bot rammen darf und gleich wieder einen Schub hat). */
  private prey(g: Game): Enemy | null {
    if (!this.skill.dash || !this.skill.ram || (g.dash.charges <= 0 && g.dash.cool > 1)) return null;
    let best: Enemy | null = null,
      bd = 9;
    for (const e of g.enemies) {
      const d = e.reel ? Math.hypot(e.x - g.x, e.z - g.z) : 1e9;
      if (d >= bd || Math.abs(e.y - g.y) > 1 || !g.arena.los(g.x, g.z, e.x, e.z, g.arena.shot)) continue;
      bd = d;
      best = e;
    }
    return best;
  }

  /** ... und ist er in Reichweite, geht es los – aber nicht, wenn man dahinter in der Glut landete. */
  private reap(g: Game, e: Enemy, alt: boolean): Controls | null {
    const d = Math.hypot(e.x - g.x, e.z - g.z);
    if (d > 4.6 || d < 0.05 || !g.dash.ready) return null;
    const x = (e.x - g.x) / d,
      z = (e.z - g.z) / d;
    for (const w of [2.6, 3.3, 3.8]) if (g.arena.inPit(g.x + x * w, g.z + z * w)) return null;
    const fx = Math.cos(g.yaw),
      fz = Math.sin(g.yaw);
    return { mx: -x * fz + z * fx, mz: x * fx + z * fz, turn: 0, fire: false, alt, dash: true };
  }

  /** Der Bot springt nur, wo er auch landen kann: nicht vor die Wand und nicht in die Glut. */
  private dash(g: Game, c: Controls): Controls {
    if (!c.dash) return c;
    const A = g.arena;
    // Richtung wie im Spiel: Laufrichtung, ohne Eingabe nach vorn
    const fx = Math.cos(g.yaw + c.turn),
      fz = Math.sin(g.yaw + c.turn);
    const ml = Math.hypot(c.mx, c.mz);
    const wx = ml > 0.3 ? (fx * c.mz - fz * c.mx) / ml : fx,
      wz = ml > 0.3 ? (fz * c.mz + fx * c.mx) / ml : fz;
    for (const d of [1.2, 2.3, 3.4]) if (A.isSolid(g.x + wx * d, g.z + wz * d)) return { ...c, dash: false };
    for (const d of [2.6, 3.3, 3.8]) if (A.inPit(g.x + wx * d, g.z + wz * d)) return { ...c, dash: false };
    // ... und nicht aus dem Schutz des Dachs hinaus in den Funkensturm
    if (g.hell.left > 0 && !A.openSky(g.x, g.z)) for (const d of [1.5, 2.6, 3.8]) if (A.openSky(g.x + wx * d, g.z + wz * d)) return { ...c, dash: false };
    // ... und nicht gegen eine Kante, an der er hängen bliebe
    if (A.hasHeights) for (const d of [0.8, 1.6, 2.4, 3.2]) if (A.groundAt(g.x + wx * d, g.z + wz * d) > g.y + 0.55) return { ...c, dash: false };
    return c;
  }

  /** Seine Eingabe für diesen Schritt. */
  controls(g: Game, dt: number): Controls {
    this.noiseT -= dt;
    if (this.noiseT <= 0) {
      this.noiseT = 0.35;
      this.noise = (Math.random() - 0.5) * 2 * this.skill.noise;
    }
    const prey = this.prey(g);
    let target = null;
    let bd = 1e9;
    for (const e of g.enemies) {
      if (e.state === 4 || e.state === 0 || e === prey) continue;
      const d = Math.hypot(e.x - g.x, e.z - g.z);
      // einen Alb, der sich verbirgt, sieht auch der Bot erst aus der Nähe
      if (e.veil > 0.5 && d > 3.2) continue;
      // eine Blutschwinge steil über dem Kopf erreicht kein Schuss – über ein Mäuerchen hinweg dagegen schon
      const bat = e.type === 'bat';
      if (bat && g.bat.aloft(e, d)) continue;
      if (d < bd && g.arena.los(g.x, g.z, e.x, e.z, bat ? g.arena.wall : g.arena.shot)) {
        bd = d;
        target = e;
      }
    }
    // der Fürst geht vor, solange einem nichts Näheres auf den Leib rückt
    const lord = g.boss;
    if (lord && lord !== target && lord.state !== 4 && lord.state !== 0 && bd > 4.5 && g.arena.los(g.x, g.z, lord.x, lord.z, g.arena.shot)) {
      target = lord;
      bd = Math.min(bd, Math.hypot(lord.x - g.x, lord.z - g.z));
    }
    // Kerne (und den Segen am Altar) einsammeln, solange kein Monster direkt vor der Nase steht
    let gmx = 0,
      gmz = 0,
      seek = false;
    if (this.skill.cores && bd > 2.6) {
      for (const p of g.pickups) {
        if (p.kind !== 'core' && p.kind !== 'boon' && p.kind !== 'waffe') continue;
        // (im Turm liegen Waffen auch hinter Toren, die noch zu sind)
        if (g.turm && !g.stations!.hier(p.x, p.z)) continue;
        const goal = p.orbit ? g.altar : p;
        this.path(g, goal.x, goal.z);
        const fx = Math.cos(g.yaw),
          fz = Math.sin(g.yaw);
        gmz = this.dir.x * fx + this.dir.z * fz;
        gmx = -this.dir.x * fz + this.dir.z * fx;
        seek = true;
      }
    }
    // wer taumelt, ist Leben wert: hin zu ihm
    if (prey && !seek) {
      this.path(g, prey.x, prey.z);
      const fx = Math.cos(g.yaw),
        fz = Math.sin(g.yaw);
      gmz = this.dir.x * fx + this.dir.z * fz;
      gmx = -this.dir.x * fz + this.dir.z * fx;
      seek = true;
    }
    // was dem Spiel nach gerade fehlt: Ampullen
    const need = !seek && bd > 2.6 ? g.rules.need : null;
    if (need) {
      this.path(g, need.x, need.z);
      const fx = Math.cos(g.yaw),
        fz = Math.sin(g.yaw);
      gmz = this.dir.x * fx + this.dir.z * fz;
      gmx = -this.dir.x * fz + this.dir.z * fx;
      seek = true;
    }
    // der Turm: eine Aufgabe, die nicht wartet, bis alle tot sind
    const drang = !seek && bd > 2.2 ? g.turm?.drang : null;
    if (drang) {
      this.path(g, drang.x, drang.z);
      const fx = Math.cos(g.yaw),
        fz = Math.sin(g.yaw);
      gmz = this.dir.x * fx + this.dir.z * fz;
      gmx = -this.dir.x * fz + this.dir.z * fx;
      seek = true;
    }
    // ist die Arena bezwungen, geht er durch das Tor
    let hunt = false;
    if (!seek && !target) {
      const goal = g.turm?.umweg(dt) ?? g.rules.quest;
      if (goal) {
        this.path(g, goal.x, goal.z);
        const fx = Math.cos(g.yaw),
          fz = Math.sin(g.yaw);
        gmz = this.dir.x * fx + this.dir.z * fz;
        gmx = -this.dir.x * fz + this.dir.z * fx;
        seek = hunt = true;
      }
    }
    // Entladung, wenn es eng wird
    let near = 0,
      close = 0;
    for (const e of g.enemies) {
      if (e.state === 4) continue;
      const d = Math.hypot(e.x - g.x, e.z - g.z);
      if (d < 3.2) near++;
      // (eine Blutschwinge über dem Kopf steht einem nicht auf den Füßen)
      if (d < 2 && !(e.type === 'bat' && e.y - g.y > 0.9)) close++;
    }
    // (mit den klassischen Waffen gibt es sie nicht: Da zündet er, was er draußen hat, sobald es sich lohnt)
    const alt = this.skill.alt && (g.rules.arsenal ? this.zuendet(g) : g.discharge.ready && (near >= 5 || (g.hp < 45 && close >= 2)));
    // Sprung: aus dem Gedränge heraus – oder quer weg, wenn ein Geschoss gleich einschlägt
    let dash = this.skill.dash && g.dash.charges > 0 && (close >= 3 || (g.hp < 50 && close >= 1));
    let dodge = false;
    if (this.skill.dash && g.dash.charges > 0 && !dash) {
      for (const s of g.shots.list) {
        const dx = g.x - s.x,
          dz = g.z - s.z;
        const d = Math.hypot(dx, dz);
        if (d < 1.9 && dx * s.vx + dz * s.vz > 0) dodge = true;
      }
      // der Haken des Schinders: quer weg, wenn er heranfliegt – und hängt man daran, reißt der Sprung die Kette
      for (const h of g.flayer.hooks) {
        const dx = g.x - h.x,
          dz = g.z - h.z;
        if (h.state === 0 && Math.hypot(dx, dz) < 2.6 && dx * h.vx + dz * h.vz > 0 && Math.abs(dx * h.vz - dz * h.vx) < 0.8) dodge = true;
      }
      if (g.flayer.hooked) dodge = true;
      // der Jäger im Turm stürmt heran
      if (g.turm?.jaeger.gefahr) dodge = true;
      // der Blick des Basilisken: im letzten Augenblick springen
      for (const e of g.enemies) {
        if (e.type !== 'basilisk' || e.state !== 2 || !e.struck) continue;
        if (e.t > e.def.windup * (e.mark === 'haste' || e.frenzy > 0 ? 0.75 : 1) - 0.2) dodge = true;
      }
      // eine Blutschwinge im Sturz: ist sie fast heran, zur Seite springen
      for (const e of g.enemies) {
        if (e.type !== 'bat' || e.state !== 5 || e.struck) continue;
        const dx = g.x - e.x,
          dz = g.z - e.z;
        if (Math.hypot(dx, dz) < 1.7 && dx * e.leapX + dz * e.leapZ > 0) dodge = true;
      }
    }
    if (dodge) dash = true;
    // ein Klageschrei, der heranjagt, wird abgeschossen – außer es steht einem etwas näher auf den Füßen
    let aim: { x: number; z: number } | null = target;
    let wd = Math.min(7, bd > 2.5 ? 1e9 : bd);
    for (const s of g.shots.list) {
      if (s.kind !== WAIL) continue;
      const d = Math.hypot(s.x - g.x, s.z - g.z);
      if (d < wd && g.arena.los(g.x, g.z, s.x, s.z, g.arena.shot)) {
        wd = d;
        aim = s;
      }
    }
    // ein Basilisk, dessen Blick schon auf einem liegt, geht vor: fällt er rechtzeitig, bricht der Blick
    if (bd > 2.5 && aim === target) {
      for (const e of g.enemies) {
        if (e.type !== 'basilisk' || e.state !== 2 || !e.struck) continue;
        aim = e;
        break;
      }
    }
    // der Turm: die Anlage, die gerade offen steht
    const scheibe = bd > 2.5 && aim === target ? (g.turm?.auftraege.scheibe ?? g.turm?.lueftung.scheibe) : null;
    if (scheibe && g.arena.los(g.x, g.z, scheibe.x, scheibe.z, g.arena.shot) && Math.hypot(scheibe.x - g.x, scheibe.z - g.z) < 9) aim = scheibe;
    // eine Blutschwinge, die schreit oder schon herabstößt, geht ebenfalls vor: wer sie abfängt, den beißt sie nicht
    if (bd > 2.5 && aim === target) {
      let sd = 1e9;
      for (const e of g.enemies) {
        if (e.type !== 'bat' || (e.state !== 2 && (e.state !== 5 || e.struck))) continue;
        const d = Math.hypot(e.x - g.x, e.z - g.z);
        if (d >= sd || g.bat.aloft(e, d) || !g.arena.los(g.x, g.z, e.x, e.z, g.arena.wall)) continue;
        sd = d;
        aim = e;
      }
    }
    // Glutsäulen: runter vom Mal, bevor es ausbricht – zu Fuß, im Notfall mit einem Sprung
    let flee = false,
      fmx = 0,
      fmz = 0;
    for (const o of g.lord.omens) {
      if (o.t >= o.at) continue;
      const dx = g.x - o.x,
        dz = g.z - o.z;
      const d = Math.hypot(dx, dz) || 0.01;
      if (d > o.r + 0.55) continue;
      const fx = Math.cos(g.yaw),
        fz = Math.sin(g.yaw);
      fmz = (dx / d) * fx + (dz / d) * fz;
      fmx = -(dx / d) * fz + (dz / d) * fx;
      flee = true;
      if (this.skill.dash && g.dash.charges > 0 && o.at - o.t < 0.3) dash = true;
    }
    // Galle der Unken: weg von dort, wo sie gleich aufschlägt, und heraus aus ihren Pfützen
    const away = (x: number, z: number, r: number): boolean => {
      const dx = g.x - x,
        dz = g.z - z;
      const d = Math.hypot(dx, dz) || 0.01;
      if (d > r) return false;
      const fx = Math.cos(g.yaw),
        fz = Math.sin(g.yaw);
      fmz = (dx / d) * fx + (dz / d) * fz;
      fmx = -(dx / d) * fz + (dz / d) * fx;
      flee = true;
      return true;
    };
    for (const p of g.toad.puddles) away(p.x, p.z, p.r + 0.35);
    // Glutbrocken: runter vom Mal, bevor er einschlägt – und heraus aus den Brandherden, die er hinterlässt
    // (in einen laufenden Ventilator geht er nicht: Er bleibt davor und schießt)
    for (const p of g.turm?.propeller.list ?? []) if (!p.gross && p.steht < 1 && away(p.x, p.z, 1.5)) break;
    for (const b of g.hell.blazes) if (b.t < b.life - 0.6 && Math.abs(g.y - b.y) < 1) away(b.x, b.z, b.r + 0.4);
    for (const m of g.hell.meteors) if (m.t < m.at && Math.abs(g.y - m.y) < 1.3 && away(m.x, m.z, METEOR_R + 0.6) && this.skill.dash && g.dash.charges > 0 && m.at - m.t < 0.3) dash = true;
    // Räder: heraus aus der Lache, ehe der Blitz einschlägt
    for (const q of g.gewitter.rods) if (q.t >= 0 && g.gewitter.within(q, g.x, g.z, 0.8) && away(q.x, q.z, 9) && this.skill.dash && g.dash.charges > 0 && q.t < q.at && q.at - q.t < 0.35 && g.gewitter.within(q, g.x, g.z)) dash = true;
    // der Sog zerrt nach Norden: weg vom Rand, solange er zieht oder gleich kommt
    if (g.sog.on && (g.sog.left > 0 || (g.sog.dueIn > 0 && g.sog.dueIn < 1.5))) for (const d of [1.2, 2.4, 3.6]) if (g.arena.inAbyss(g.x, g.z - d) && away(g.x, g.z - d, 4)) break;
    for (const s of g.toad.globs) if (away(s.tx, s.tz, 1.6) && this.skill.dash && g.dash.charges > 0 && s.T - s.t < 0.25) dash = true;
    // der Funkensturm der Hölle: unter das nächste Dach, kurz bevor er losbricht, solange er tobt und solange man noch brennt
    if ((g.hell.left > 0 || (g.hell.dueIn > 0 && g.hell.dueIn < 3.6) || g.hell.ablaze) && g.exposed) {
      const roof = g.arena.nearestRoof(g.x, g.z);
      if (roof) {
        this.path(g, roof.x, roof.z);
        const fx = Math.cos(g.yaw),
          fz = Math.sin(g.yaw);
        fmz = this.dir.x * fx + this.dir.z * fz;
        fmx = -this.dir.x * fz + this.dir.z * fx;
        flee = true;
      }
    }
    // Pause: er wartet abseits des Altars – wer dort stehen bleibt, ruft die nächste Welle
    if (g.director.resting && !seek) away(g.altar.x, g.altar.z, 3.6);
    // mitten hinein, wenn genug im Weg steht
    if (prey && !flee && !dodge) {
      const c = this.reap(g, prey, alt);
      if (c) return c;
    }
    if (this.skill.dash && this.skill.ram && !flee && !dodge && g.dash.ready) {
      const to = this.charge(g);
      if (to) {
        const fx = Math.cos(g.yaw),
          fz = Math.sin(g.yaw);
        const c = this.dash(g, { mx: -to.x * fz + to.z * fx, mz: to.x * fx + to.z * fz, turn: 0, fire: false, alt, dash: true });
        if (c.dash) return c;
      }
    }
    // solange niemand da ist, lädt er nach
    // (und mit der Chaingun lässt er die Läufe schon drehen, wenn gleich jemand um die Ecke kommt)
    const gehalten = this.haelt(g, dt, bd, aim === target ? target : null);
    if (gehalten.hin) aim = gehalten.hin;
    const halt = this.skill.alt && !aim && g.rules.arsenal?.zweit?.art === 'dreht' && g.enemies.some((e) => e.state !== 4 && Math.hypot(e.x - g.x, e.z - g.z) < 12);
    const calm = { alt, ...(halt && { halt }), dash, load: !aim && (g.rules.arsenal ?? g.rules.relic).canLoad, slot: this.slot(g, aim ? bd : 99, target) };
    const klinge = !!g.rules.arsenal?.def.klinge;
    // (auf dem Weg zum Tor blickt er dorthin, wohin er geht)
    if (!aim && hunt) {
      const d = angDiff(Math.atan2(this.dir.z, this.dir.x), g.yaw);
      const turn = clamp(d, -this.skill.turn * dt, this.skill.turn * dt);
      const fx = Math.cos(g.yaw + turn),
        fz = Math.sin(g.yaw + turn);
      return this.dash(g, this.safe(g, { mx: flee ? fmx : -this.dir.x * fz + this.dir.z * fx, mz: flee ? fmz : this.dir.x * fx + this.dir.z * fz, turn, fire: false, ...calm }));
    }
    if (!aim) return this.dash(g, this.safe(g, { mx: flee ? fmx : seek ? gmx : 0, mz: flee ? fmz : seek ? gmz : 0.6, turn: 1.8 * dt, fire: false, ...calm }));
    const diff = angDiff(Math.atan2(aim.z - g.z, aim.x - g.x) + this.noise, g.yaw);
    const side = Math.sin(g.time * 0.6) > 0 ? 1 : -1;
    // (mit kurzer Reichweite muss er näher heran)
    const short = (g.rules.arsenal ?? g.rules.relic).reach !== null;
    const nearT = klinge ? 1.5 : short ? 3.5 : 4,
      farT = klinge ? 2 : short ? 7 : 9;
    const solo = this.zielt(g, bd, target, aim === target && Math.abs(diff) < 0.1 + this.skill.noise);
    return this.dash(
      g,
      this.safe(g, {
        mx: flee ? fmx : dodge ? side : seek ? gmx : side,
        mz: flee ? fmz : dodge ? 0 : seek ? gmz : bd < nearT ? -1 : bd > farT ? (klinge ? 1 : 0.7) : 0,
        turn: clamp(diff, -this.skill.turn * dt, this.skill.turn * dt),
        fire: !solo && Math.abs(diff) < 0.1 + this.skill.noise * 1.5,
        alt: alt || solo || (gehalten.halt && !this.hielt),
        halt: gehalten.halt,
        dash,
        slot: calm.slot,
      }),
    );
  }

  /** Die zweite Taste der klassischen Waffen, wo er dafür nicht zielen muss: Granaten zündet er, sobald zwei an einer stehen, die Plasmakugel lässt er unter
   * dreien platzen */
  private zuendet(g: Game): boolean {
    const a = g.rules.arsenal!;
    if (!a.zweitBereit) return false;
    const um = (m: { x: number; y: number; z: number }, R: number): number => g.enemies.filter((e) => g.solidFoe(e) && Math.abs(e.y - m.y) < 1.6 && Math.hypot(e.x - m.x, e.z - m.z) < R).length;
    if (a.zweit!.art === 'platzt') return a.plasma.list.some((m) => um(m, 1.8) >= 3);
    return a.zweit!.art === 'zuendet' && a.granaten.list.some((m) => (m.sorte === 'riss' ? um(m, 3) >= 3 : um(m, 1.9) >= 2));
  }

  /** ... und wo er zielen muss: Steht nur ein Schwacher vor ihm, nimmt er einen Lauf; ist er mit der Machete noch nicht heran, wirft er sie */
  private zielt(g: Game, d: number, ziel: { x: number; z: number; hp?: number } | null, trifft: boolean): boolean {
    const a = g.rules.arsenal;
    if (!this.skill.alt || !a || !ziel || !trifft || !a.zweitBereit) return false;
    if (a.zweit!.art === 'wirft') return d > 2.6 && d < 8;
    // (der Schwenk ist für viele Kleine vor ihm, der Fächer für einen ganzen Haufen, der Stoß für alle in einer Bahn, sobald der Laser heiß genug ist)
    const vorn = (weit: number, bogen: number): number => g.enemies.filter((e) => g.solidFoe(e) && Math.hypot(e.x - g.x, e.z - g.z) < weit && Math.abs(angDiff(Math.atan2(e.z - g.z, e.x - g.x), g.yaw)) < bogen).length;
    if (a.zweit!.art === 'schwenkt') return d < 7 && vorn(8, 0.6) >= 4;
    if (a.zweit!.art === 'faecher') return a.ammo >= 3 && d > 4.5 && vorn(14, 0.35) >= 5;
    if (a.zweit!.art === 'stoss') {
      const c = Math.cos(g.yaw),
        s = Math.sin(g.yaw);
      const bahn = g.enemies.filter((e) => g.solidFoe(e) && (e.x - g.x) * c + (e.z - g.z) * s > 0 && Math.abs((e.z - g.z) * c - (e.x - g.x) * s) < 1 && Math.hypot(e.x - g.x, e.z - g.z) < 16).length;
      return a.laser.heiss > 0.85 && bahn >= 3;
    }
    return a.zweit!.art === 'einlauf' && a.ammo === 2 && d < 3.5 && (ziel.hp ?? 99) <= 8 && g.enemies.filter((e) => g.solidFoe(e) && Math.hypot(e.x - g.x, e.z - g.z) < 3.5).length === 1;
  }

  /** ... und wo er sie hält: Mit der Pistole zielt er auf Schwere, die noch weit weg sind, mit dem Plasmagewehr fährt er über alle vor ihm (`hin`: dorthin
   * blickt er als Nächstes), mit der Flinte leert er das Rohr, wenn sie ihn bedrängen */
  private haelt(g: Game, dt: number, d: number, ziel: Enemy | null): { halt: boolean; hin?: Enemy } {
    const a = g.rules.arsenal;
    const war = (this.hielt = this.haltT > 0);
    let halt = false,
      hin: Enemy | undefined;
    if (this.skill.alt && a?.zweitBereit && ziel) {
      const ab = (e: Enemy): number => Math.abs(angDiff(Math.atan2(e.z - g.z, e.x - g.x), g.yaw));
      const weg = (e: Enemy): number => Math.hypot(e.x - g.x, e.z - g.z);
      const { art } = a.zweit!;
      if (art === 'zielt') halt = d > (war ? 2.5 : 5) && ziel.hp >= (war ? 0 : 6) && this.haltT < 1.6 && (a.zweitschuss.ziel < 1 || ab(ziel) > 0.05 + this.skill.noise * 0.5);
      else if (art === 'leert') halt = ab(ziel) < 0.4 && g.enemies.filter((e) => g.solidFoe(e) && weg(e) < 4.2 && ab(e) < 0.7).length >= (war ? 2 : 4);
      else if (art === 'markiert') {
        const { marken } = a.zweitschuss;
        const offen = g.enemies.filter((e) => g.solidFoe(e) && !marken.some((m) => m.wer === e) && ab(e) < 1 && weg(e) < 20 && g.arena.los(g.x, g.z, e.x, e.z, g.arena.shot)).sort((x, y) => ab(x) - ab(y));
        halt = d > 3 && this.haltT < 1.1 && offen.length >= (war ? 1 : 3);
        if (halt) hin = offen[0];
      }
    }
    this.haltT = halt ? this.haltT + dt : 0;
    return { halt, hin };
  }

  /** Mit den klassischen Waffen: Stehen sie dicht beisammen oder ist es ein Fürst, nimmt er den Raketenwerfer (nicht direkt vor der Nase), auf eine
   * kleinere Gruppe den Granatwerfer, auf eine große, die verstreut steht, eine Gravitationsgranate, stehen sie in einer Reihe, den Laser. Nah nimmt er die Doppelflinte oder die Flinte; was fliegt oder weit weg
   * ist, bekommt das Plasmagewehr, der Rest die Chaingun, die Plasmakanone, dann die Uzi – und die Pistole, wenn alle leer sind. Kommt ihm dabei
   * einer nah, zieht er die Machete. Besondere Munition: Super Schrot, wenn ihn mehrere bedrängen oder ein Schwerer vor ihm steht, Explosionsgeschosse auf zwei,
   * die beisammenstehen, Dum-Dum statt der gewöhnlichen Kugeln */
  private slot(g: Game, d: number, ziel: { x: number; z: number; type?: string } | null): number {
    const a = g.rules.arsenal,
      id = this.wunsch(g, d, ziel);
    // (hat er sie schon, lässt er die Taste in Ruhe: Zwei teilen sich eine, da käme sonst die andere)
    return !a || !id || id === (a.next ?? a.id) ? -1 : WAFFEN[id].platz;
  }
  private wunsch(g: Game, d: number, ziel: { x: number; z: number; type?: string } | null): WaffenId | null {
    const a = g.rules.arsenal;
    // (ist niemand zu sehen, lässt er die Finger davon: Vielleicht greift er gerade von selbst zur nächsten)
    // (ist ein Riss offen oder gleich, greift er sofort nach etwas anderem und schießt hinein)
    const riss = !!a && (a.granaten.list.some((m) => m.sorte === 'riss') || a.risse.list.some((r) => !r.zu && r.t < 1.8));
    if (!a || (a.held < 1.2 && !(riss && a.id === 'gravitation')) || a.loading || d > 40) return null;
    const hat = (id: WaffenId): boolean => a.bleibt(id) > 0;
    if (ziel && !riss && d > 3.5 && d < 12 && hat('gravitation') && g.enemies.filter((e) => Math.hypot(e.x - ziel.x, e.z - ziel.z) < 4.5).length >= (a.id === 'gravitation' ? 4 : 5)) return 'gravitation';
    const beisammen = ziel && d > 3 ? g.enemies.filter((e) => Math.hypot(e.x - ziel.x, e.z - ziel.z) < 3).length : 0;
    if (beisammen && hat('raketenwerfer') && (ziel!.type === 'lord' || beisammen >= (a.id === 'raketenwerfer' ? 2 : 4))) return 'raketenwerfer';
    if (d < 12 && hat('granatwerfer') && beisammen >= (a.id === 'granatwerfer' ? 2 : 3)) return 'granatwerfer';
    if (d < 3 && hat('superschrot') && ziel?.type !== 'lord' && (ziel?.type === 'brute' || g.enemies.filter((e) => Math.hypot(e.x - g.x, e.z - g.z) < 3.4).length >= (a.id === 'superschrot' ? 2 : 3))) return 'superschrot';
    if (d < (a.id === 'doppelflinte' || a.id === 'superschrot' ? 6 : 4) && hat('doppelflinte')) return 'doppelflinte';
    if (d < 14 && hat('spreng') && beisammen >= (a.id === 'spreng' ? 1 : 2)) return 'spreng';
    if (ziel && hat('laser')) {
      const n = Math.hypot(ziel.x - g.x, ziel.z - g.z) || 1,
        dx = (ziel.x - g.x) / n,
        dz = (ziel.z - g.z) / n;
      const reihe = g.enemies.filter((e) => g.rayHit(e, dx, dz, 20) >= 0).length;
      if (reihe >= (a.id === 'laser' ? 2 : 3)) return 'laser';
    }
    if (hat('plasmagewehr') && (ziel?.type === 'bat' || d > (a.id === 'plasmagewehr' ? 6 : 9))) return 'plasmagewehr';
    // (sie holt ihm auch neue Munition; an einen Schweren oder einen Fürsten geht er damit nicht heran)
    const leer = [...a.besitz.keys()].every((id) => !WAFFEN[id].kaliber || !hat(id));
    if (leer && ziel?.type !== 'lord' && ziel?.type !== 'brute' && d < (a.id === 'machete' ? 5 : 3)) return 'machete';
    return hat('flinte') && d < (a.id === 'flinte' ? 8 : 5.5) ? 'flinte' : hat('chaingun') ? 'chaingun' : hat('plasmagewehr') ? 'plasmagewehr' : hat('laser') ? 'laser' : hat('plasma') ? 'plasma' : hat('uzi') ? 'uzi' : hat('dumdum') ? 'dumdum' : 'pistole';
  }

  /**
   * Fluchtprobe (?sim&flucht=300): der Bot hört auf zu schießen und rennt zu einer fernen Stelle –
   * so lässt sich messen, ob Davonlaufen Luft verschafft.
   */
  flee(g: Game, dt: number): Controls {
    if (!this.fleeGoal || Math.hypot(this.fleeGoal.x - g.x, this.fleeGoal.z - g.z) < 2) {
      // unter ein paar fernen Stellen die, um die am wenigsten Brut steht
      let best = 1e9;
      for (let k = 0; k < 12; k++) {
        const c = g.arena.randomOpen(g.x, g.z, 16, 34, 60);
        let n = 0;
        for (const e of g.enemies) if (Math.hypot(e.x - c.x, e.z - c.z) < 9) n++;
        for (const e of g.enemies) if (Math.hypot(e.x - (g.x + c.x) / 2, e.z - (g.z + c.z) / 2) < 6) n++;
        if (n < best) {
          best = n;
          this.fleeGoal = c;
        }
      }
    }
    const A = g.arena;
    if (!this.field || this.field.length !== A.w * A.h) this.field = new Int16Array(A.w * A.h);
    A.fillField(this.field, this.fleeGoal!.x, this.fleeGoal!.z, true);
    this.goal = '';
    A.fieldDir(this.field, g.x, g.z, this.dir, true);
    const diff = angDiff(Math.atan2(this.dir.z, this.dir.x), g.yaw);
    return this.dash(g, this.safe(g, { mx: 0, mz: Math.abs(diff) < 1.2 ? 1 : 0.3, turn: clamp(diff, -6 * dt, 6 * dt), fire: false, alt: false, dash: g.dash.charges > 0 && Math.abs(diff) < 0.4 }));
  }

  /** Der Bot nimmt irgendeinen der angebotenen Segen, Pakte und Kerne. */
  pick(g: Game): void {
    const { relic, arsenal } = g.rules;
    if (arsenal?.wahl) arsenal.waehlt(Math.floor(Math.random() * arsenal.wahl.length));
    if (relic.offer) relic.choose(Math.floor(Math.random() * (relic.offer.length + (g.core ? 1 : 0))));
    if (g.pact.offer) g.pact.sign(g.pact.offer[Math.floor(Math.random() * g.pact.offer.length)]);
    if (g.choice) g.takePerk(g.choice[Math.floor(Math.random() * g.choice.length)]);
    if (g.turm?.laden?.offen) {
      this.kauft(g);
      g.turm.laden.offen = false;
    }
  }

  /** Im Laden des Turms: erst Munition, wenn etwas fast leer ist, dann Segen und Waffen, wie es kommt (Segen etwas öfter), bis das Geld nicht mehr reicht */
  kauft(g: Game): void {
    const laden = g.turm!.laden!,
      a = g.rules.arsenal!;
    for (const k of a.kaliber) {
      if (a.vorrat[k] > KALIBER[k].most * 0.25) continue;
      const w = laden.waren.munition.find((w) => w.cal === k);
      if (w) laden.kauf(w);
    }
    for (;;) {
      const [segen, waffen] = (['segen', 'waffen'] as const).map((b) => laden.waren[b].filter((w) => laden.geht(w)));
      const was = segen.length && (!waffen.length || Math.random() < 0.6) ? segen : waffen;
      if (!was.length) return;
      laden.kauf(was[Math.floor(Math.random() * was.length)]);
    }
  }
}
