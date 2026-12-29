// Die Brut als Ganzes: ein Monster betritt die Arena (spawn, brand), die Schleife über alle (update) mit
// dem, was jedes betrifft – Raureif, Glut, Wasser, Brand, Fühlung, Benommenheit, Bewegung, Gedränge –, und
// dem Verteiler, der das Verhalten seiner Art aufruft (alb, foot, lord, …). Dazu, was mehrere brauchen:
// stun, slowOf, ownGoal.
//
// Die Liste selbst (g.enemies) bleibt in Game, ebenso damage() und kill(): die gehören zu den Waffen.
import type { Enemy } from '../entities';
import type { Game } from '../game';
import { clamp, damp, rand } from '../../core/util';
import { BURN_TIME, EMBER_COLS, FLAME, FROST, FROST_SLOW, GRAVITY, PLAYER_R, S_CHASE, S_DOWN, S_DYING, S_LEAP, S_SPAWN, S_WINDUP, SPAWN_TIME } from '../common';
import { STEP_UP } from '../arena';
import { REEL_PACE } from '../mercy';
import { LAST_SPEED } from '../data/waves';
import { BILE, BRASS, ENEMIES, type EType, type Mark, MARK_IDS, MARKS } from '../data/enemies';
import { FLOOD_SLOW, WATER_SLOW_MOB } from '../mechanics/flood';
import { ICE_ACC, ICE_KDEC } from '../mechanics/snow';
import { BAT_FALL, BAT_FIRST0, BAT_FIRST1, BAT_TIGHT } from './bat';
import { tmpDir } from './common';
import { ESCORT_NEAR, ESCORT_TIME } from './squads';

/**
 * Fühlung: die Brut weiß nicht mehr von selbst, wo der Spieler steckt. Sie sieht ihn (freie Sicht
 * bis SIGHT) oder wittert ihn aus der Nähe (bis SENSE_STEPS Schritte Weg). Reißt beides länger als
 * TRACK_LOST ab, folgt sie nur noch seiner Fährte – mit TRAIL_SPEED ihres Tempos. Irrlichter und
 * Schemen sind Geister: sie verlieren niemanden.
 */
const SIGHT = 15,
  SENSE_STEPS = 9,
  SENSE_EVERY = 0.25,
  TRAIL_SPEED = 0.5,
  /** frisch aus der Pforte weiß die Brut so lange (s), wohin sie soll – auch ohne Sicht */
  FRESH_SCENT = 10;
export const TRACK_LOST = 2;
/**
 * Abgehängt: wer die Fährte so lange (s) verloren hat, so weit (Schritte Weg) zurückliegt und außer
 * Sicht ist, den holt die Gruft zurück – er verschwindet, und sein Preis fließt in den Nachschub,
 * der an den Brutpforten beim Spieler neu antritt.
 */
const RECALL_AFTER = 6,
  RECALL_STEPS = 24;
/** Raureif: so langsam ist der Fürst dann – er gibt weniger nach als die übrigen (FROST_SLOW) */
const FROST_LORD = 0.6;
const DIE_TIME = 0.28;
/**
 * Menschen (die Bande im Turm): so schnell stehen sie in der Tür – und so lange sackt zusammen, wer gezeichnet ist (der Ghul
 * nicht: er zählt nur so lange mit wie das übrige Fußvolk, sein Bild fällt trotzdem zu Ende)
 */
const MAN_ENTER = 0.3;
export const MAN_FALL = 0.5;
/** Pulverfass: Blählinge platzen schon bei einem Streifschuss der Nachbarn */
const POWDER_HP = 3;

export class Brood {
  /** Wie viele gerade nur der Fährte folgen – und wie viele die Gruft zurückgeholt hat (für die Auswertung) */
  lost = 0;
  recalls = 0;
  /** Eigentore: Monster, die an der eigenen Brut zugrunde gingen (Galle, Häschersprung). */
  ownGoals = 0;
  /** Auswertung: wie viele von jeder Art angetreten sind */
  spawnLog: Partial<Record<EType, number>> = {};

  constructor(private readonly g: Game) {}

  /** Ein Monster tritt aus dem Licht. */
  spawn(type: EType, x: number, z: number): Enemy {
    const g = this.g;
    const def = ENEMIES[type];
    this.spawnLog[type] = (this.spawnLog[type] ?? 0) + 1;
    const e: Enemy = {
      type,
      def,
      x,
      y: g.arena.groundAt(x, z),
      z,
      vx: 0,
      vy: 0,
      vz: 0,
      kx: 0,
      kz: 0,
      hp: def.hp,
      state: S_SPAWN,
      t: 0,
      anim: Math.random() * 3,
      flash: 0,
      cool:
        type === 'spitter'
          ? rand(0.6, 1.6)
          : type === 'toad'
            ? rand(1, 2.2)
            : type === 'ringer'
              ? rand(2, 3)
              : type === 'leaper'
                ? rand(0.5, 1.3)
                : type === 'basilisk'
                  ? rand(1.2, 2.4)
                  : type === 'banshee'
                    ? rand(1.5, 3)
                    : type === 'pyro'
                      ? rand(0.5, 1.4)
                      : type === 'marauder'
                        ? rand(0.6, 1.5)
                      : type === 'bat'
                        ? rand(BAT_FIRST0, BAT_FIRST1)
                        : type === 'gunner' || type === 'trooper'
                          ? rand(0.5, 1.3)
                          : type === 'heavy' || type === 'merc'
                            ? rand(0.8, 1.6)
                            : type === 'maw' || type === 'rattler'
                              ? rand(0.3, 1)
                              : 0,
      burn: 0,
      sink: 0,
      detour: 0,
      chill: 0,
      seed: Math.random() * 6.283,
      gone: false,
      spawnT: def.human ? MAN_ENTER : SPAWN_TIME,
      dieT: type === 'bat' ? BAT_FALL : def.drawn && type !== 'grunt' && type !== 'brute' && type !== 'spitter' && type !== 'bloater' && type !== 'skull' && type !== 'leaper' && type !== 'imp' && type !== 'pyro' && type !== 'revenant' && type !== 'flayer' && type !== 'ringer' && type !== 'banshee' && type !== 'basilisk' && type !== 'alb' && type !== 'wraith' && type !== 'toad' && type !== 'marauder' && type !== 'familiar' && type !== 'rattler' ? MAN_FALL : DIE_TIME,
      dashHit: 0,
      toss: 0,
      tossLen: 0,
      tossX: 0,
      tossZ: 0,
      mark: null,
      ward: 0,
      wardFlash: 0,
      maxHp: def.hp,
      act: 0,
      actN: 0,
      volley: 0,
      aim: 0,
      blind: 0,
      near: 0,
      frenzy: 0,
      leapX: 0,
      leapZ: 0,
      leapT: 0,
      leapD: 1,
      struck: false,
      blown: false,
      fuse: type === 'wraith' ? rand(1.4, 2.8) : type === 'flayer' ? rand(1.5, 3.5) : 0,
      acid: 0,
      powder: 0,
      daze: 0,
      fresh: true,
      reel: false,
      reeled: false,
      reelT: 0,
      proof: 0,
      throb: 0,
      jolt: 0,
      swept: null,
      banner: null,
      pack: null,
      packT: 0,
      lead: null,
      escort: false,
      laserT: 0,
      track: -FRESH_SCENT,
      senseT: Math.random() * SENSE_EVERY,
      lives: type === 'revenant' ? 1 : 0,
      veil: 0,
      wheel: Math.random() < 0.5 ? 1 : -1,
      wheelT: 0,
      post: false,
    };
    // Morsch: alles zerfällt beim ersten Treffer – nur Koloss, Schinder und Rippenmaul (und der Langfinger) halten ein paar mehr aus
    if (g.mutator === 'brittle' && type !== 'lord') e.hp = type === 'brute' || type === 'flayer' || type === 'maw' ? Math.ceil(def.hp / 5) : type === 'thief' ? 3 : 1;
    else if (g.mutator === 'powder' && type === 'bloater') e.hp = POWDER_HP;
    g.meet(type);
    g.enemies.push(e);
    // (Blutschwingen erscheinen hoch oben und senken sich herab)
    if (type === 'bat') g.bat.roost(e);
    // (die Bande im Turm tritt nicht aus dem Licht: sie kommt durch die Tür)
    if (def.human) return e;
    g.parts.burst(x, e.y + def.fly + def.h * 0.5, z, 8, def.gore, 1.6, 0.5, 0.05, 2.2);
    // (ein Rudel Wichte kündigt sich nicht mit Grollen an – es keckert; ein Schwarm flattert)
    // (und was aus einer Flasche fällt, klirrt schon)
    if (type === 'familiar') return e;
    if (type === 'imp') g.sfx.chitter(g.volAt(x, z));
    else if (type === 'bat') g.sfx.flutter(g.volAt(x, z));
    else g.sfx.spawn();
    return e;
  }

  /** Zeichnet ein Monster: es trägt fortan ein Mal (zufällig, wenn keins genannt ist). */
  brand(e: Enemy, mark: Mark = MARK_IDS[Math.floor(Math.random() * MARK_IDS.length)]): void {
    const g = this.g;
    if (e.type === 'lord' || e.type === 'thief' || e.def.minor || e.def.human) return;
    e.mark = mark;
    // der Schild wächst mit dem Zorn; ein Koloss trägt einen dickeren
    if (mark === 'shield') e.ward = 4 + Math.min(4, g.lord.kills) + (e.type === 'brute' ? 6 : 0);
    e.spawnT = 0.8;
    const col = MARKS[mark].col;
    g.parts.burst(e.x, e.y + e.def.fly + e.def.h * 0.5, e.z, 14, col, 2.5, 0.6, 0.05, 2.2);
    g.flashes.push({ x: e.x, y: e.y + e.def.fly + e.def.h * 0.5, z: e.z, radius: 4, col, t: 0, life: 0.4, ball: 0 });
  }

  update(real: number): void {
    const g = this.g;
    const A = g.arena;
    const px = g.x,
      pz = g.z;
    const terrain = A.hasHeights || A.hasWater;
    g.marauder.hatchOut(real);
    let lost = 0;
    g.alb.tick(real);
    g.basilisk.tick();
    g.bat.tick(real);
    g.gang.tick(real);
    for (const e of g.enemies) {
      const d = e.def;
      if (e.type === 'alb') g.alb.veil(e, real);
      e.flash = Math.max(0, e.flash - real * 9);
      e.wardFlash = Math.max(0, e.wardFlash - real * 6);
      e.chill = Math.max(0, e.chill - real);
      // Raureif und Frosthauch: erstarrte Monster leben in Zeitlupe – sie laufen, schlagen und
      // zaubern langsamer. Wer schon zerfällt, zerfällt im gewohnten Tempo.
      const slowed = e.state === S_DYING ? 1 : this.slowOf(e);
      const dt = real * slowed;
      // auf blankem Eis kommen Läufer nur träge in Fahrt – und schlittern weit, wenn man sie trifft
      const slick = d.fly === 0 && A.hasIce && A.onIce(e.x, e.z);
      const acc = 1 - Math.exp(-(slick ? ICE_ACC : 8) * dt);
      const kdec = Math.exp(-(slick ? ICE_KDEC : 7) * dt);
      if (slowed < 1 && Math.random() < real * 7) {
        g.parts.spawn(e.x + rand(-0.3, 0.3) * d.w, e.y + d.fly + d.h * rand(0.2, 0.95), e.z + rand(-0.3, 0.3) * d.w, 0, rand(-0.5, -0.1), 0, rand(0.3, 0.5), 0.04, FROST, 0, 1);
      }
      e.t += dt;
      // Flieger schweben über die Glut hinweg; wer läuft, muss außen herum – oder brennt
      const ground = d.fly === 0;
      // (Blutschwingen fliegen in ihrer eigenen Höhe)
      if (e.type === 'bat') g.bat.soar(e, dt);
      else if (terrain) this.settle(e, ground, dt);
      // Wasser: Läufer waten hindurch und werden langsam; was brennt, erlischt
      const inWater = terrain && ground && e.state !== S_DYING && e.vy === 0 && A.inWater(e.x, e.z);
      if (inWater) {
        if (e.sink < 0.05 && Math.hypot(e.x - px, e.z - pz) < 14) g.splash(e.x, e.z, 6, Math.random() < 0.3 ? 0.35 : 0);
        e.burn = 0;
      }
      const inLava = ground && A.hasLava && e.state !== S_DYING && A.inLava(e.x, e.z);
      if (inLava) {
        if (e.sink < 0.05) {
          // hineingestoßen: es zischt und spritzt
          g.sfx.sizzle(false);
          for (let i = 0; i < 10; i++) {
            g.parts.spawn(e.x + rand(-0.3, 0.3), A.surfaceAt(e.x, e.z) + 0.05, e.z + rand(-0.3, 0.3), rand(-1.5, 1.5), rand(1.5, 3.5), rand(-1.5, 1.5), rand(0.3, 0.6), 0.055, EMBER_COLS[i % 3], 5, 1);
          }
        }
        e.burn = BURN_TIME;
      }
      // die Glutflut: wer unten steht, brennt, solange sie steht
      if (ground && e.state !== S_DYING && g.flood.scalds(e.y)) e.burn = Math.max(e.burn, 0.5);
      e.sink = damp(e.sink, inLava || inWater ? 1 : 0, 12, dt);
      if (e.burn > 0 && e.state !== S_DYING) {
        // Brand frisst sich durch: große Monster verlieren entsprechend mehr (der Fürst nicht mehr als ein Koloss)
        e.burn -= dt;
        e.hp -= (0.8 + 0.08 * Math.min(d.hp, 30)) * dt;
        if (Math.random() < dt * 26) {
          g.parts.spawn(
            e.x + rand(-0.3, 0.3) * d.w,
            e.y + d.fly + d.h * rand(0.25, 0.85),
            e.z + rand(-0.3, 0.3) * d.w,
            rand(-0.3, 0.3),
            rand(0.9, 1.9),
            rand(-0.3, 0.3),
            rand(0.25, 0.45),
            0.07,
            FLAME[Math.floor(Math.random() * 3)],
            -1.5,
            1,
          );
        }
        if (e.hp <= 0) {
          g.kill(e, true);
          continue;
        }
      }
      // Feuer am Bandelier des Marodeurs: gleich knallt es
      if (e.burn > 0 && e.type === 'marauder') g.marauder.spark(e);
      if (e.powder > 0 && e.state !== S_DYING && g.marauder.smoulder(e, dt)) continue;
      if (e.state === S_SPAWN) {
        if (e.t >= e.spawnT) {
          e.state = S_CHASE;
          e.t = 0;
        }
        continue;
      }
      if (e.state === S_DYING) {
        if (e.type === 'lord') g.lord.dying(e, dt);
        if (e.t >= e.dieT) e.gone = true;
        continue;
      }
      if (e.state === S_DOWN) {
        g.foot.lie(e, dt);
        continue;
      }
      // Posten (Turm): rührt sich nicht, bis er den Spieler bemerkt
      if (e.post && g.gang.waits(e, Math.hypot(px - e.x, pz - e.z), dt)) {
        e.vx = e.vz = 0;
        continue;
      }
      e.cool -= dt;
      e.frenzy = Math.max(0, e.frenzy - dt);
      e.jolt = Math.max(0, e.jolt - dt);
      e.toss = Math.max(0, e.toss - dt);
      // Galle ätzt auch die Brut – nur wer fliegt oder springt, kommt trocken hinüber
      if (g.toad.puddles.length && ground && e.state !== S_LEAP && g.toad.soak(e, dt)) continue;

      const dx = px - e.x,
        dz = pz - e.z;
      const dist = Math.hypot(dx, dz) || 0.001;
      const ux = dx / dist,
        uz = dz / dist;
      // Irrlichter schlüpfen durch die Stäbe der Fallgitter, Speier spucken hindurch
      const slip = e.type === 'skull';
      // der Schemen schwebt durch jede Mauer
      const ghost = e.type === 'wraith';
      // freie Bahn zum Spieler? Für Läufer zählt Glut dabei als Hindernis
      // (Blutschwingen brauchen freie Bahn im Raum: über Mäuerchen hinweg, unter Dächern hindurch)
      const see =
        ghost ||
        (e.type === 'bat'
          ? A.airLine(e.x, e.y + d.fly, e.z, px, g.y + d.fly, pz, d.h)
          : ground
            ? A.losWalk(e.x, e.z, px, pz)
            : A.los(e.x, e.z, px, pz, slip || e.type === 'spitter' ? A.hard : A.solid));
      // Hiebe und Bisse treffen nur, wer auf gleicher Höhe steht – nicht den, der oben an der Kante lehnt
      const level = Math.abs(e.y - g.y) < 0.75;
      let nx = ux,
        nz = uz;
      e.detour -= dt;
      if (!see || e.detour > 0) {
        A.flowDir(e.x, e.z, tmpDir, ground, slip);
        nx = tmpDir.x;
        nz = tmpDir.z;
      }
      // Fühlung: sehen oder aus der Nähe wittern. Reißt beides ab, bleibt nur die Fährte – und wer
      // weit abgehängt ist, den holt die Gruft zurück (Geister, Fürst und Langfinger ausgenommen)
      let trail = 1;
      if (!slip && !ghost && e.type !== 'lord' && e.type !== 'thief' && !g.dead) {
        e.senseT -= real;
        if (e.senseT <= 0) {
          e.senseT += SENSE_EVERY;
          const steps = this.stepsAt(e.x, e.z, ground);
          // (unter dem Vorzeichen Hetzjagd verliert niemand die Fährte – und die Bande im Turm hat Funk)
          if ((steps >= 0 && steps <= SENSE_STEPS) || e.frenzy > 0 || d.human || g.mutator === 'hunt' || (dist < SIGHT && (see || A.los(e.x, e.z, px, pz, A.shot)))) e.track = Math.min(e.track, 0);
          else {
            e.track += SENSE_EVERY;
            if (e.track > RECALL_AFTER && (steps < 0 || steps > RECALL_STEPS) && this.recall(e, dist)) continue;
          }
        }
        if (e.track > TRACK_LOST) {
          trail = TRAIL_SPEED;
          lost++;
        }
      }
      // Raserei (Mal), der Glockenschlag des Glöckners und Hetzjagd (Mutator) machen Beine
      const haste = e.mark === 'haste';
      const fast = haste || e.frenzy > 0;
      const slow = !ground ? 1 : g.flood.deep(e.y) ? FLOOD_SLOW : inWater ? WATER_SLOW_MOB : 1;
      // der Langfinger rennt immer gleich schnell – er soll einzuholen bleiben
      const spd = d.speed * (e.type === 'thief' ? 1 : g.director.speedMul * (g.director.lastFew ? LAST_SPEED : 1) * (haste ? 1.45 : fast ? 1.4 : 1) * (g.mutator === 'hunt' ? 1.25 : 1)) * slow * trail;
      if (fast && Math.random() < dt * 18) {
        g.parts.spawn(e.x + rand(-0.25, 0.25) * d.w, e.y + d.fly + d.h * rand(0.1, 0.75), e.z + rand(-0.25, 0.25) * d.w, 0, rand(0.2, 0.9), 0, 0.32, 0.05, haste ? MARKS.haste.col : BRASS, 0, 1);
      }

      // benommen: steht, taumelt und holt zu nichts aus – gleich, was es ist
      const dazed = e.daze > 0;
      if (dazed) {
        e.daze -= dt;
        e.cool = Math.max(e.cool, 0.25);
      }
      // Rotte: der Tross hält sich beim Bannerträger, bis der das Zeichen gibt oder der Spieler zu nahe kommt
      if (e.escort) {
        if (!e.lead) e.escort = false;
        else if (dist < ESCORT_NEAR) g.squads.rally(e.lead);
      }
      if (e.escort && !dazed) g.squads.follow(e, spd, nx, nz);
      switch (dazed || e.escort ? null : e.type) {
        case 'grunt':
        case 'brute':
        case 'revenant':
        case 'imp':
        case 'thug':
          g.foot.step(e, dist, ux, uz, nx, nz, spd, see, level, fast);
          break;

        case 'gunner':
          g.gang.gunner(e, dt, dist, ux, uz, nx, nz, spd, fast);
          break;

        case 'merc':
          g.gang.merc(e, dt, dist, ux, uz, nx, nz, spd, level, fast);
          break;

        case 'trooper':
          g.gang.trooper(e, dt, dist, ux, uz, nx, nz, spd, fast);
          break;

        case 'heavy':
          g.gang.heavy(e, dt, dist, ux, uz, nx, nz, spd, level, fast);
          break;

        case 'skull':
          g.foot.skull(e, dist, nx, nz, spd, level);
          break;

        case 'spitter':
          g.foot.spitter(e, dist, ux, uz, nx, nz, spd, see, fast);
          break;

        case 'bloater':
          g.foot.bloater(e, dist, nx, nz, spd, level);
          break;

        case 'leaper':
          g.leaper.step(e, dt, dist, ux, uz, nx, nz, spd, see, level, fast);
          break;

        case 'wraith':
          g.wraith.step(e, dt, dist, ux, uz, spd, level, fast);
          // ist er gerade gehuscht, steht er schon woanders
          if (e.state === S_SPAWN) continue;
          break;

        case 'toad':
          g.toad.step(e, dist, ux, uz, nx, nz, spd, see, fast);
          break;

        case 'ringer':
          g.ringer.step(e, dist, ux, uz, nx, nz, spd, see);
          break;

        case 'thief':
          g.thief.step(e, dt, dist, spd);
          // entwischt?
          if (e.state === S_DYING) continue;
          break;

        case 'alb':
          g.alb.step(e, dt, dist, ux, uz, nx, nz, spd, see, level, fast);
          break;

        case 'basilisk':
          g.basilisk.step(e, dt, dist, ux, uz, nx, nz, spd, fast);
          break;

        case 'banshee':
          g.banshee.step(e, dist, ux, uz, nx, nz, spd, see, fast);
          break;

        case 'flayer':
          g.flayer.step(e, dt, dist, ux, uz, nx, nz, spd, see, level, fast);
          break;

        case 'marauder':
          g.marauder.step(e, dt, dist, ux, uz, nx, nz, spd, see, level, fast);
          break;

        case 'familiar':
          g.marauder.familiar(e, dt, dist, ux, uz, nx, nz, spd, see, level, fast);
          break;

        case 'rattler':
          g.rattler.step(e, dt, dist, ux, uz, nx, nz, spd, see, fast);
          break;

        case 'pyro':
          g.pyro.step(e, dist, ux, uz, nx, nz, spd, see, fast);
          break;

        case 'bat':
          g.bat.step(e, dt, dist, ux, uz, nx, nz, spd, see, fast);
          break;

        case 'maw':
          g.maw.step(e, dt, dist, ux, uz, nx, nz, spd, level, fast);
          break;

        case 'lord':
          g.lord.step(e, dt, dist, ux, uz);
          // ist er gerade durch den Raum gesprungen, steht er schon woanders
          if (e.state === S_SPAWN) continue;
          break;
      }
      // die Wunschbewegung steht jetzt in tmpDir – wer benommen ist, hat keine; wer taumelt (mercy.ts), schleppt sich noch dahin
      // (umgeworfen nicht: erst muss er wieder stehen)
      const drag = dazed && e.reel && e.toss <= 0 ? spd * REEL_PACE : 0;
      const wx = dazed ? nx * drag : tmpDir.x,
        wz = dazed ? nz * drag : tmpDir.z;

      if (e.pack && e.packT >= 0) {
        // der Bannerträger holt zum ersten Mal aus: das ist das Zeichen
        e.packT += dt;
        if (e.state === S_WINDUP || e.state === S_LEAP || e.packT > ESCORT_TIME) g.squads.rally(e);
      }
      e.anim += dt * (0.4 + (0.6 * Math.hypot(wx, wz)) / Math.max(spd, 0.01));
      e.vx += (wx - e.vx) * acc;
      e.vz += (wz - e.vz) * acc;
      e.kx *= kdec;
      e.kz *= kdec;
      let bumped: boolean;
      if (ghost) {
        this.drift(e, (e.vx + e.kx) * dt, (e.vz + e.kz) * dt);
        bumped = false;
      } else if (e.type === 'bat') {
        bumped = A.moveAir(e, (e.vx + e.kx) * dt, (e.vz + e.kz) * dt, d.radius * 0.8, e.y + d.fly, e.y + d.fly + d.h);
        // stößt sie beim Kreisen an (eine Mauer, ein Dach, zu niedrig für ihre Höhe), dreht sie um –
        // und zieht ihren Kreis fortan enger
        if (bumped && e.state === S_CHASE && e.wheelT <= 0) {
          e.wheel = -e.wheel;
          e.wheelT = 0.8;
          e.fuse = Math.min(BAT_TIGHT, e.fuse + 0.7);
        }
      } else if (ground && A.hasLava) {
        // aus eigenem Antrieb nie in die Glut – Rückstoß dagegen schleudert sie auch hinein
        bumped = A.moveGround(e, e.vx * dt, e.vz * dt, d.radius * 0.8);
        A.moveStep(e, e.kx * dt, e.kz * dt, d.radius * 0.8);
      } else if (ground) {
        // Läufer nehmen Treppen, aber keine Kanten – hinunter fallen sie einfach
        bumped = A.moveStep(e, (e.vx + e.kx) * dt, (e.vz + e.kz) * dt, d.radius * 0.8);
      } else {
        bumped = A.move(e, (e.vx + e.kx) * dt, (e.vz + e.kz) * dt, d.radius * 0.8, e.type === 'lord' ? A.tall : slip ? A.hard : A.solid);
      }
      // Der Sichtstrahl ist dünn, der Körper nicht: wer trotz freier Sicht an einer Ecke hängt, nimmt den Weg außen herum
      if (bumped && ground && see) e.detour = 0.5;
    }

    this.lost = lost;
    // die ersten Male steht dabei, was eben geschehen ist
    if (lost >= 4) g.learn('faehrte');

    this.jostle();
    if (g.enemies.some((e) => e.gone)) g.enemies = g.enemies.filter((e) => !e.gone);
  }

  /** Löst das Gedränge auf: niemand steht im anderen, niemand im Spieler. */
  private jostle(): void {
    const g = this.g;
    const px = g.x,
      pz = g.z;
    const list = g.enemies;
    for (let i = 0; i < list.length; i++) {
      const a = list[i];
      // (über einen Haufen Gebein steigt man hinweg)
      if (a.state === S_DYING || a.state === S_DOWN) continue;
      for (let j = i + 1; j < list.length; j++) {
        const b = list[j];
        if (b.state === S_DYING || b.state === S_DOWN) continue;
        // (was hoch über dem anderen fliegt, drängt ihn nicht)
        if ((a.type === 'bat' || b.type === 'bat') && Math.abs(a.y - b.y) > 0.7) continue;
        const dx = b.x - a.x,
          dz = b.z - a.z;
        const min = (a.def.radius + b.def.radius) * 0.92;
        const d2 = dx * dx + dz * dz;
        if (d2 >= min * min) continue;
        const d = Math.sqrt(d2);
        let nx: number, nz: number;
        if (d < 1e-4) {
          const ang = Math.random() * 6.283;
          nx = Math.cos(ang);
          nz = Math.sin(ang);
        } else {
          nx = dx / d;
          nz = dz / d;
        }
        // schwere Monster weichen weniger; niemand wird dabei in die Glut gedrängt
        const wa = b.def.radius / (a.def.radius + b.def.radius);
        const push = (min - d) * 0.6;
        this.shove(a, -nx * push * wa, -nz * push * wa);
        this.shove(b, nx * push * (1 - wa), nz * push * (1 - wa));
      }
      // nicht im Spieler stehen
      const dx = a.x - px,
        dz = a.z - pz;
      const min = a.def.radius + PLAYER_R;
      const d2 = dx * dx + dz * dz;
      // (eine Blutschwinge über seinem Kopf oder im Sturz schiebt er nicht beiseite)
      if (d2 < min * min && d2 > 1e-6 && a.state !== S_SPAWN && !(a.type === 'bat' && (a.state === S_LEAP || a.y - g.y > 0.9))) {
        const d = Math.sqrt(d2);
        this.shove(a, (dx / d) * (min - d), (dz / d) * (min - d));
      }
    }
  }

  /**
   * Gelände unter einem Monster: Läufer stehen auf dem Boden und fallen über Kanten hinab;
   * Flieger gleiten über alles hinweg und steigen schon vor einer Kante auf deren Höhe.
   */
  private settle(e: Enemy, ground: boolean, dt: number): void {
    const g = this.g;
    const A = g.arena;
    if (!ground) {
      const floor = A.groundBox(e.x, e.z, 0.7);
      e.y += clamp(floor - e.y, -4 * dt, 6 * dt);
      return;
    }
    const floor = A.groundBox(e.x, e.z, e.def.radius * 0.8);
    if (e.vy === 0 && floor >= e.y - STEP_UP) {
      e.y = floor;
      return;
    }
    e.vy -= GRAVITY * dt;
    e.y += e.vy * dt;
    if (e.y > floor) return;
    e.y = floor;
    e.vy = 0;
  }

  /** Schiebt ein Monster beiseite: Läufer nie in die Glut, den Fürsten nie unter niedrige Decken. */
  private shove(e: Enemy, dx: number, dz: number): void {
    const g = this.g;
    const A = g.arena;
    const r = e.def.radius * 0.8;
    if (e.type === 'wraith') this.drift(e, dx, dz);
    else if (e.type === 'bat') A.moveAir(e, dx, dz, r, e.y + e.def.fly, e.y + e.def.fly + e.def.h);
    else if (e.def.fly === 0) A.moveGround(e, dx, dz, r);
    else A.move(e, dx, dz, r, e.type === 'lord' ? A.tall : e.type === 'skull' ? A.hard : A.solid);
  }

  /** Der Schemen kennt keine Mauern: er treibt frei durch den Raum und bleibt nur in der Arena. */
  private drift(e: Enemy, dx: number, dz: number): void {
    const g = this.g;
    e.x = clamp(e.x + dx, 1.2, g.arena.w - 1.2);
    e.z = clamp(e.z + dz, 1.2, g.arena.h - 1.2);
  }

  /** Zeitlupe eines Monsters: 1 = keine; unter Raureif oder Frosthauch deutlich weniger */
  slowOf(e: Enemy): number {
    const g = this.g;
    return g.frost > 0 || e.chill > 0 ? (e.type === 'lord' ? FROST_LORD : FROST_SLOW) : 1;
  }

  /** Schritte Weg von dort bis zum Spieler (zu Fuß um Glut und Kanten herum); -1: kein Weg */
  private stepsAt(x: number, z: number, ground: boolean): number {
    const g = this.g;
    const A = g.arena;
    const cx = Math.floor(x),
      cz = Math.floor(z);
    if (cx < 0 || cz < 0 || cx >= A.w || cz >= A.h) return -1;
    return (ground ? A.flowWalk : A.flow)[cz * A.w + cx];
  }

  /**
   * Abgehängt und außer Sicht: die Gruft holt das Monster zurück. Es verschwindet ohne Aufhebens,
   * sein Preis fließt in den Nachschub – der tritt an den Brutpforten beim Spieler neu an.
   * Rotten bleiben beisammen, Gezeichnete bleiben in der Arena: die will man noch erlegen.
   */
  private recall(e: Enemy, dist: number): boolean {
    const g = this.g;
    if (e.state !== S_CHASE || e.mark || e.banner || e.lead || e.pack || e.daze > 0) return false;
    if (dist < 30 && g.arena.los(e.x, e.z, g.x, g.z, g.arena.shot)) return false;
    e.state = S_DYING;
    e.t = 0;
    e.dieT = 0;
    e.gone = true;
    g.director.refund(e.def.cost);
    this.recalls++;
    return true;
  }

  /** Reißt ein Monster aus dem, was es gerade vorhatte, und lässt es benommen stehen. */
  stun(o: Enemy, secs: number): void {
    // ein Haufen Gebein taumelt nicht
    if (o.state === S_DOWN) return;
    o.daze = Math.max(o.daze, secs);
    if (o.state === S_LEAP) {
      o.leapT = 0;
      o.swept = null;
    }
    if (o.state !== S_SPAWN) {
      o.state = S_CHASE;
      o.t = 0;
    }
  }

  /**
   * Die Brut erledigt sich gegenseitig: zählt als Kill des Spielers – und doppelt, denn er hat sie
   * dorthin gelockt.
   */
  ownGoal(e: Enemy): void {
    const g = this.g;
    const bonus = Math.round(e.def.score * g.level * g.greed);
    g.kill(e, true);
    g.score += bonus;
    this.ownGoals++;
    g.notes.tick('EIGENTOR', BILE);
  }
}
