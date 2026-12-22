// Die Regie: Wellen und ihre Vorzeichen, Nachschub nach Vorrat, Druck und Gezeiten, wer als Nächstes
// antritt (pickType) und in welcher Zahl (spawnPack) – und wann Fürst, Langfinger, Rotten und
// Sonderwaffen an der Reihe sind. Wo es geschieht, wissen die Brutpforten (ai/rifts.ts).
//
// Welle und Vorzeichen selbst (g.wave, g.mutator) sind Stand der Partie und bleiben in Game, ebenso der
// Zorn (g.wrath, g.markChance): den braucht auch der Schaden.
import type { Game } from '../game';
import { rand } from '../../core/util';
import { BLOOD, S_DYING, SPAWN_TIME, WHITE } from '../common';
import { ENEMIES, type EType } from '../data/enemies';
import { MUT_IDS, MUTATORS, type MutId } from '../data/perks';
import { BAT_FROM, BAT_PACK } from './bat';
import { TRACK_LOST } from './brood';
import { IMP_PACK } from './foot';
import { SQUAD_FROM, SQUAD_TWO } from './squads';
import { THIEF_FROM } from './thief';

/** So lange dauert eine Welle (s) */
const WAVE_TIME = 24;
/**
 * Nachschub je Sekunde (in Kosten der Brut): die ersten Wellen zieht er zügig an, ab FLOW_KNEE nur
 * noch sacht. Die Gruft wird mit der Zeit gefährlicher – Arten, Rotten, Male, Zorn –, aber nicht
 * mehr voller.
 */
const FLOW_BASE = 0.5,
  FLOW_WAVE = 0.34,
  FLOW_KNEE = 8,
  FLOW_LATE = 0.11;
/**
 * Gezeiten: jede Welle rollt an und ebbt ab. Bis TIDE_TURN (Anteil der Welle) kommt der Ansturm,
 * danach nur noch ein Rinnsal – Zeit, aufzuräumen und Luft zu holen, ehe die nächste anrollt.
 */
const TIDE_TURN = 0.58,
  TIDE_SURGE = 1.5,
  TIDE_EBB = 0.3;
/**
 * Auftakt: die Partie beginnt mit einer Handvoll, nicht mit einem Schwall. Die Zahl der Monster,
 * die zugleich da sein dürfen, wächst von OPEN_HEADS um OPEN_RATE je Sekunde (drei sind es immer;
 * später greifen die Grenzen der Welle); und die erste Welle bekommt nur FLOW_FIRST des Nachschubs.
 */
const OPEN_HEADS = 2,
  OPEN_RATE = 0.25,
  FLOW_FIRST = 0.75;
/**
 * Druck: die Kosten aller Monster, die dem Spieler im Umkreis PRESS_R auf den Fersen sind. Liegt
 * er über der Grenze der Welle, hält der Regisseur den Nachschub zurück – wer bedrängt ist,
 * bekommt nicht noch mehr auf den Hals. Die Grenze wächst wie der Nachschub: erst zügig, dann sacht.
 */
const PRESS_R = 10,
  PRESS_BASE = 6,
  PRESS_WAVE = 1.3,
  PRESS_KNEE = 11,
  PRESS_LATE = 0.2,
  PRESS_MAX = 30,
  /** in der Ebbe liegt die Grenze so viel tiefer */
  PRESS_EBB = 0.55,
  /**
   * Solange ein Fürst wütet, liegt sie ebenfalls tiefer (der Kampf soll lesbar bleiben) – aber ab der
   * Welle BOSS_PRESS_FROM mit jeder Welle etwas weniger: sein Gefolge wächst. So steigt der Druck auch
   * nach den ersten Minuten weiter, ohne dass die Grenze selbst höher läge als ohne Fürst.
   */
  BOSS_PRESS = 0.7,
  BOSS_PRESS_FROM = 12,
  BOSS_PRESS_STEP = 0.011,
  /** so viel darf in der ganzen Arena unterwegs sein (in Kosten: Vielfaches der Druckgrenze; in Köpfen dazu) */
  FIELD_PER_PRESS = 1.9,
  ALIVE_PER_PRESS = 1.25,
  /** ... und so viel davon darf noch auf dem Weg zu ihm sein: wer davonläuft, zieht kein Heer hinter sich her */
  ROUTE_PER_PRESS = 1.2,
  /** sucht ein so großer Teil der Brut (in Kosten) noch nach dem Spieler, schickt die Gruft nichts nach: wer sie abhängt, hat Ruhe */
  LOST_HOLD = 0.4,
  LOST_HOLD_MAX = 10;
/**
 * Wichte und Feuerteufel sind Beigabe: sie kommen zum übrigen Nachschub hinzu, nicht an seiner
 * Stelle. Ihr Auftritt verbraucht deshalb nur diesen Bruchteil des Takts, in dem der Regisseur
 * nachschiebt – sonst füllt das billige Kanonenfutter die Reihen langsamer wieder auf als ein
 * Auftritt, der mehr kostet, und das Spiel wird leichter (der Bot hielt als Templer 6 % länger durch).
 */
const FODDER_BEAT = 0.25;
/**
 * Mit den Wellen wird die Brut schneller – aber nur bis hierhin: das Fußvolk bleibt deutlich
 * langsamer als der Spieler (davonlaufen muss sich lohnen). Schnell sind die, deren Art es ist:
 * Irrlichter, Häscher im Satz, Raserei, Glockenschlag, Hetzjagd.
 */
const SPEED_WAVE = 0.0125,
  SPEED_WAVE_MAX = 0.2;
const MUT_EVERY = 3;
/** Fällt das Vorzeichen auf einen Blutmond, hat erst sein Banner Zeit – dann geht der Mond auf */
const MUT_HERALD = 3.2;
/**
 * So viel dichter kommt der Nachschub unter einem Vorzeichen: was beim ersten Treffer zerfällt
 * oder den Rausch füttert, darf zahlreicher sein.
 */
const MUT_FLOW: Partial<Record<MutId, number>> = { brittle: 1.7, swarm: 1.2, fever: 1.25, powder: 1.3 };
/** Pulverfass: Blählinge kommen zu dritt und platzen schon bei einem Streifschuss der Nachbarn */
const POWDER_PACK = 3;
/** Der erste Fürst erwacht mit dieser Welle, danach alle BOSS_EVERY Wellen */
const BOSS_WAVE = 5;
const BOSS_EVERY = 4;
/** so lange nach dem Banner erscheint er – Zeit, sich umzusehen */
const BOSS_DELAY = 2.6;
/**
 * Der Zorn (g.wrath) macht die Brut schneller, ihren Nachschub dichter und hebt die Druckgrenze – aber
 * nur bis hierhin, und mehr als ALIVE_MAX stehen nie zugleich im Raum.
 */
const WRATH_SPEED = 0.01,
  WRATH_SPEED_MAX = 0.1,
  WRATH_FLOW = 0.1,
  WRATH_FLOW_MAX = 0.5,
  WRATH_PRESS = 0.5,
  WRATH_PRESS_MAX = 5,
  ALIVE_MAX = 48;
/** ab dieser Welle liegt alle ARM_EVERY Wellen eine Sonderwaffe bereit – kurz nach dem Wellenbanner */
const ARM_FROM = 2,
  ARM_EVERY = 2,
  ARM_DELAY = 3.5;

export class Director {
  /** Nachschub: der Vorrat (in Kosten der Brut) und > 0: Pause bis zum nächsten Auftritt */
  budget = 0;
  private spawnT = 0.6;
  /** Spielzeit, zu der die nächste Welle beginnt */
  nextWave = 0;
  /** Tempo der Brut: wächst mit Welle und Zorn */
  speedMul = 1;
  /** s, die der Nachschub schon auf Abgehängte wartet */
  private astrayT = 0;
  /** Druck auf den Spieler und seine Grenze, wie der Regisseur sie zuletzt gemessen hat (für die Auswertung) */
  press = 0;
  pressCap = 0;
  /** Ebbt die Welle gerade ab? */
  ebb = false;
  /**
   * Was den Nachschub zuletzt aufgehalten hat (für die Auswertung): 0 nichts, 1 Druck, 2 Feld, 3 auf dem
   * Weg, 4 Abgehängte, 5 Köpfe, 6 Vorrat leer, 7 keine Pforte recht, 8 Atempause nach dem Fürsten
   */
  hold = 0;

  /** > 0: der Fürst ist angekündigt und erscheint gleich */
  bossIn = 0;
  /** ein Fürst war fällig, während der letzte noch lebte */
  private bossDue = false;
  /** > 0: der Blutmond wartet noch, bis das Vorzeichen der Welle sein Banner hatte */
  heraldIn = 0;
  /** > 0: Atempause, nachdem ein Fürst gefallen ist */
  calmT = 0;
  private lastMut: MutId | null = null;
  /** alle Vorzeichen der Partie, in der Reihenfolge ihres Auftretens (für die Auswertung) */
  mutLog: MutId[] = [];
  /** > 0: gleich liegt eine Sonderwaffe bereit */
  private armIn = 0;

  /** Zum Testen: nur diese Art kommt als Nachschub – bzw. diese Arten kommen gar nicht */
  only: EType | null = null;
  readonly banned = new Set<EType>();

  constructor(private readonly g: Game) {}

  /** Füttert die Arena laufend mit Nachschub; der Druck wächst mit der Zeit. */
  update(dt: number): void {
    const g = this.g;
    const t = g.time;
    // Fallgitter wechseln im Takt der Wellen: kurz vorher rasseln die, die sich gleich bewegen
    if (g.arena.gates.length > 0 && !g.arena.sealed) g.gates.direct();
    if (t >= this.nextWave) this.startWave(t);
    if (this.armIn > 0) {
      this.armIn -= dt;
      if (this.armIn <= 0) g.arms.spawn();
    }
    if (g.squads.due > 0) {
      g.squads.due -= dt;
      if (g.squads.due <= 0) {
        // solange ein Fürst wütet oder die Gruft den Atem anhält, wartet die Rotte vor der Tür
        if (g.boss || this.bossIn > 0 || this.heraldIn > 0 || this.calmT > 0) g.squads.due = 1;
        else {
          g.squads.send();
          if (--g.squads.left > 0) g.squads.due = rand(8, 11);
        }
      }
    }
    if (g.thief.due > 0) {
      g.thief.due -= dt;
      if (g.thief.due <= 0 && !g.boss && this.bossIn <= 0 && this.heraldIn <= 0 && !this.banned.has('thief')) g.thief.appear();
    }
    if (this.heraldIn > 0) {
      this.heraldIn -= dt;
      if (this.heraldIn <= 0) this.heraldBoss();
    }
    if (this.bossIn > 0) {
      this.bossIn -= dt;
      if (this.bossIn <= 0) g.lord.appear();
    }
    // nach dem Fall des Fürsten hält die Gruft kurz den Atem an
    g.rifts.update(dt);
    if (this.calmT > 0) {
      this.calmT -= dt;
      this.hold = 8;
      return;
    }
    // solange er wütet, kommt weniger Fußvolk nach – der Kampf soll lesbar bleiben
    const bossK = g.boss ? 0.55 : 1;
    const D = g.diff;
    const w = g.wave;
    const wrath = g.wrath;
    const mutK = (g.mutator && MUT_FLOW[g.mutator]) || 1;
    // Gezeiten: erst der Ansturm, dann die Ebbe (die erste Welle ist ohnehin ein Rinnsal)
    const ebb = (this.ebb = w > 1 && 1 - (this.nextWave - t) / WAVE_TIME > TIDE_TURN);
    // Der Nachschub wächst die ersten Wellen zügig, danach nur noch sacht – und er staut sich nicht
    // mehr zu einem Schwall auf: was der Regisseur zurückhält, verfällt bis auf einen kleinen Vorrat.
    // (Zurückgeholte zählen obendrauf: sie kommen wieder.)
    const flow = (FLOW_BASE + FLOW_WAVE * Math.min(w, FLOW_KNEE) + FLOW_LATE * D.ramp * Math.max(0, w - FLOW_KNEE)) * (ebb ? TIDE_EBB : w > 1 ? TIDE_SURGE : FLOW_FIRST) * bossK * mutK * (1 + Math.min(WRATH_FLOW_MAX, WRATH_FLOW * wrath)) * D.flow;
    const stock = Math.min(30, 10 + 1.5 * w);
    if (this.budget < stock) this.budget = Math.min(stock, this.budget + flow * dt);
    this.spawnT -= dt;
    // Druck: was dem Spieler im Umkreis auf den Fersen ist – und was insgesamt unterwegs ist
    let alive = 0,
      press = 0,
      field = 0,
      astray = 0;
    for (const e of g.enemies) {
      if (e.state === S_DYING) continue;
      alive++;
      field += e.def.cost;
      if (e.track > TRACK_LOST) astray += e.def.cost;
      else if (Math.hypot(e.x - g.x, e.z - g.z) < PRESS_R) press += e.def.cost;
    }
    // Die Grenze des Drucks steigt mit den Wellen (und dem Zorn) – aber sie hat ein Ende: mehr, als
    // sich lesen und bekämpfen lässt, stürzt sich nie zugleich auf den Spieler.
    const cap =
      Math.min(PRESS_MAX, PRESS_BASE + PRESS_WAVE * Math.min(w, PRESS_KNEE) + PRESS_LATE * D.ramp * Math.max(0, w - PRESS_KNEE) + Math.min(WRATH_PRESS_MAX, WRATH_PRESS * wrath)) *
      (ebb ? PRESS_EBB : 1) *
      (g.boss ? Math.min(1, BOSS_PRESS + BOSS_PRESS_STEP * Math.max(0, w - BOSS_PRESS_FROM)) : 1) *
      (mutK > 1 ? 1.3 : 1) *
      D.flow;
    this.press = press;
    this.pressCap = cap;
    // Abgehängte halten den Nachschub auf – aber nur eine Weile: wer sich bloß versteckt und die
    // Verirrten im Kreis führt, bekommt nach ein paar Sekunden trotzdem wieder Besuch.
    const strayed = astray > field * LOST_HOLD;
    this.astrayT = strayed ? this.astrayT + dt : Math.max(0, this.astrayT - dt * 0.5);
    if (alive === 0 && t > 0.5) this.spawnT = Math.min(this.spawnT, 0);
    if (this.spawnT > 0) return;
    // ein paar sind immer da; darüber hinaus nur, solange der Spieler Luft hat
    this.hold =
      alive < 3
        ? 0
        : press >= cap
          ? 1
          : field >= cap * FIELD_PER_PRESS
            ? 2
            : field - press >= cap * ROUTE_PER_PRESS
              ? 3
              : strayed && this.astrayT < LOST_HOLD_MAX
                ? 4
                : alive >= Math.min(ALIVE_MAX, 6 + cap * ALIVE_PER_PRESS, OPEN_HEADS + t * OPEN_RATE * D.flow)
                  ? 5
                  : 0;
    if (this.hold) {
      this.spawnT = 0.15;
      return;
    }

    const type = this.pickType();
    // Irrlichter, Wichte und Blutschwingen kommen im Rudel; die Dreierrotte des Pulverfasses gibt es zum Preis von zweien
    const cost = ENEMIES[type].cost * (type === 'skull' ? 4 : type === 'imp' ? IMP_PACK : type === 'bat' ? BAT_PACK : type === 'bloater' && g.mutator === 'powder' ? 2 : 1);
    // (liegen gerade alle Pforten zu fern, wartet der Nachschub, bis eine nachgerückt ist – der
    // Schwarm braucht keine Pforte: er kommt von oben)
    const p = this.budget >= cost || alive < 3 ? (type === 'bat' ? g.bat.swoopIn() : g.rifts.entry(false)) : null;
    if (p) {
      this.spawnPack(type, p);
      this.budget = Math.max(-3, this.budget - cost);
      // im Takt, nicht im Schwall: auch ein voller Vorrat kommt Stück für Stück
      this.spawnT = rand(0.2, 0.7) / (1 + Math.min(1, 0.05 * w));
      // (Wichte und Feuerteufel sind Beigabe: nach ihnen geht es fast ohne Pause weiter – außer es
      // kommt zum Testen ohnehin nichts anderes)
      if (!this.only && (type === 'imp' || type === 'pyro')) this.spawnT *= FODDER_BEAT;
    } else {
      this.hold = this.budget >= cost || alive < 3 ? 7 : 6;
      this.spawnT = 0.15;
    }
  }

  /** Die nächste Welle rollt an: Banner, Vorzeichen, Fürst, Langfinger, Rotten. */
  private startWave(t: number): void {
    const g = this.g;
    g.wave++;
    this.nextWave = t + WAVE_TIME;
    // die Welle rollt an: ein Schwung gleich zu Beginn
    this.budget += Math.min(12, 1 + g.wave) * g.diff.flow;
    this.speedMul = (1 + Math.min(SPEED_WAVE_MAX, (g.wave - 1) * SPEED_WAVE) + Math.min(WRATH_SPEED_MAX, WRATH_SPEED * g.wrath)) * g.diff.speed;
    // ... und aus neuer Richtung: eine der Pforten zieht um
    if (g.rifts.list.length) g.rifts.list[g.wave % g.rifts.list.length].life = 0;
    g.banner = 'WELLE ' + g.wave;
    g.bannerCol = WHITE;
    g.bannerSub = '';
    g.bannerT = 2.6;
    const def = g.arena.def;
    if (g.wave === 1 && def.tip) {
      // was an dieser Arena anders ist, steht gleich unter der ersten Welle
      g.bannerSub = def.tip;
      g.bannerSubCol = def.tipCol ?? WHITE;
      g.bannerT = 4.5;
    }
    if (g.wave > 1) {
      g.sfx.wave();
      // der alte Kern lädt ab jetzt nicht mehr nach und läuft aus – der neue wartet am Altar
      g.coreRefill = false;
      g.altarCore();
    }
    if (!g.arms.none && g.wave >= ARM_FROM && (g.wave - ARM_FROM) % ARM_EVERY === 0) this.armIn = ARM_DELAY;
    // Schutzsiegel laden sich mit jeder Welle neu – aufgesammelte bleiben
    g.wards = Math.max(g.wards, g.perks.ward);
    // jede dritte Welle steht unter einem Vorzeichen
    const mut = g.wave % MUT_EVERY === 0 ? this.pickMutator() : null;
    this.setMutator(mut);
    if ((g.wave >= BOSS_WAVE && (g.wave - BOSS_WAVE) % BOSS_EVERY === 0) || this.bossDue) {
      // Blutmond: ein Fürst erwacht – lebt der letzte noch, kommt der nächste eine Welle später
      this.bossDue = g.boss !== null;
      if (!this.bossDue) {
        // unter einem Vorzeichen hat erst dessen Banner Zeit, dann geht der Mond auf
        if (mut) this.heraldIn = MUT_HERALD;
        else this.heraldBoss();
      }
    } else {
      if (g.wave >= 7 && g.wave % 3 === 1) this.spawnPack('brute');
      // ab und zu schleicht ein Langfinger herein (zum Goldrausch immer) – nie zum Blutmond
      if ((g.wave >= g.thief.wave || mut === 'gold') && g.wave >= THIEF_FROM && !g.boss) {
        g.thief.due = rand(5, 14);
        g.thief.wave = g.wave + 3 + Math.floor(Math.random() * 2);
      }
      // Rotten: je Welle zieht ein fester Trupp gemeinsam ein, später zwei – nur nicht, wenn das
      // Vorzeichen ohnehin bestimmt, was kommt
      if (g.wave >= SQUAD_FROM && mut !== 'swarm' && mut !== 'powder' && !this.only) {
        g.squads.due = rand(6, 12);
        g.squads.left = g.wave >= SQUAD_TWO ? 2 : 1;
      }
    }
  }

  private spawnPack(type: EType, p: { x: number; z: number } = this.g.rifts.entry(true)!): void {
    const g = this.g;
    const bat = type === 'bat';
    const n = type === 'skull' ? (g.mutator === 'swarm' ? 6 : 4) : type === 'imp' ? IMP_PACK : bat ? BAT_PACK : type === 'bloater' && g.mutator === 'powder' ? POWDER_PACK : 1;
    for (let i = 0; i < n; i++) {
      let x = p.x,
        z = p.z;
      if (i > 0) {
        // (der Schwarm erscheint locker verteilt – aber nicht in der Mauer)
        const far = bat ? 1.3 : 0.3;
        x += rand(-far, far);
        z += rand(-far, far);
        if (bat && g.arena.collides(x, z, 0.3)) {
          x = p.x;
          z = p.z;
        }
      }
      const e = g.brood.spawn(type, x, z);
      // (Wichte purzeln einer nach dem anderen aus der Pforte, Blutschwingen fallen nacheinander ein)
      if (type === 'imp') e.spawnT = SPAWN_TIME + i * 0.1;
      else if (bat) e.spawnT = SPAWN_TIME + i * 0.09;
      // der Zorn der Gruft zeichnet einen Teil des Nachschubs
      if (Math.random() < g.markChance) g.brood.brand(e);
    }
  }

  private pickType(): EType {
    const g = this.g;
    const w = g.wave;
    if (this.only) return this.only;
    if (g.mutator === 'swarm') return 'skull';
    if (g.mutator === 'powder') return Math.random() < 0.7 ? 'bloater' : 'grunt';
    // von den Besonderen sind nie zu viele zugleich unterwegs
    const count: Partial<Record<EType, number>> = {};
    for (const e of g.enemies) count[e.type] = (count[e.type] ?? 0) + 1;
    const has = (t: EType): number => count[t] ?? 0;
    const opts: [EType, number][] = [['grunt', 5]];
    if (w >= 2) opts.push(['skull', 2]);
    if (w >= 3 && has('spitter') < 2 + w / 3) opts.push(['spitter', 1.5 + w * 0.1]);
    if (w >= 3 && has('leaper') < Math.min(6, 2 + w / 4)) opts.push(['leaper', 1.2 + w * 0.05]);
    if (w >= 4) opts.push(['bloater', 1.4]);
    if (w >= 4 && has('slime') < Math.min(4, 1 + w / 5)) opts.push(['slime', 0.9]);
    if (w >= 5 && has('wraith') < Math.min(5, 1 + w / 4)) opts.push(['wraith', 0.9 + w * 0.04]);
    if (w >= 6 && has('brute') < 1 + w / 6) opts.push(['brute', 0.3 + w * 0.03]);
    if (w >= 6 && has('toad') < Math.min(3, 1 + w / 7)) opts.push(['toad', 0.8 + w * 0.03]);
    if (w >= 7 && has('ringer') < (w >= 12 ? 2 : 1)) opts.push(['ringer', 0.5]);
    // das Grauen: erst die Wiedergänger, dann nach und nach, was schlimmer ist
    if (w >= 5 && has('revenant') < Math.min(5, 1 + w / 4)) opts.push(['revenant', 1.1 + w * 0.03]);
    if (w >= 7 && has('alb') < Math.min(4, 2 + Math.floor((w - 6) / 6))) opts.push(['alb', 0.8 + w * 0.03]);
    if (w >= 8 && has('basilisk') < (w >= 14 ? 2 : 1)) opts.push(['basilisk', 0.6 + w * 0.02]);
    if (w >= 9 && has('banshee') < (w >= 15 ? 2 : 1)) opts.push(['banshee', 0.55]);
    if (w >= 10 && has('flayer') < (w >= 18 ? 2 : 1)) opts.push(['flayer', 0.3 + w * 0.015]);
    // die Wichte: Kanonenfutter im Rudel – und die Feuerteufel, die aus der zweiten Reihe werfen
    if (w >= 2 && has('imp') < 12) opts.push(['imp', 1.7]);
    if (w >= 4 && has('pyro') < Math.min(5, 1 + w / 3)) opts.push(['pyro', 1 + w * 0.05]);
    // der Schwarm: Blutschwingen – ein neuer erst, wenn vom letzten kaum noch welche kreisen
    if (w >= BAT_FROM && has('bat') < Math.min(8, 2 + w / 3)) opts.push(['bat', 0.9 + w * 0.03]);
    // manche Arenen mischen anders, z. B. mehr Flieger, wo Läufer Umwege machen müssen
    const mix = g.arena.def.mix;
    if (mix) for (const o of opts) o[1] *= mix[o[0]] ?? 1;
    if (this.banned.size) for (const o of opts) if (this.banned.has(o[0])) o[1] = 0;
    let sum = 0;
    for (const o of opts) sum += o[1];
    let r = Math.random() * sum;
    for (const o of opts) {
      r -= o[1];
      if (r <= 0) return o[0];
    }
    return 'grunt';
  }

  /** Ein Vorzeichen, das zu dieser Welle passt – nie dasselbe zweimal hintereinander. */
  private pickMutator(): MutId {
    const g = this.g;
    const pool = MUT_IDS.filter((id) => MUTATORS[id].from <= g.wave && id !== this.lastMut);
    return pool[Math.floor(Math.random() * pool.length)];
  }

  /** Stellt die Welle unter ein Vorzeichen (oder hebt es auf). Öffentlich nur zum Testen. */
  setMutator(id: MutId | null): void {
    const g = this.g;
    g.mutator = id;
    if (!id) return;
    this.lastMut = id;
    this.mutLog.push(id);
    const m = MUTATORS[id];
    g.banner = m.name;
    g.bannerCol = m.col;
    g.bannerSub = m.desc;
    g.bannerSubCol = m.col;
    g.bannerT = 4.2;
    g.sfx.mutator();
    if (id === 'brittle') {
      // auch wer schon da ist, wird morsch
      for (const e of g.enemies) if (e.type !== 'lord') e.hp = Math.min(e.hp, e.type === 'brute' || e.type === 'flayer' ? Math.ceil(e.def.hp / 5) : e.type === 'thief' ? 3 : 1);
    }
  }

  /** Kündigt den Fürsten an: Banner, Glocke, der Mond färbt sich rot. Kurz darauf erscheint er. */
  heraldBoss(): void {
    const g = this.g;
    this.bossIn = BOSS_DELAY;
    g.banner = 'BLUTMOND';
    g.bannerCol = BLOOD;
    g.bannerSub = g.lord.name + ' ERWACHT';
    g.bannerSubCol = BLOOD;
    g.bannerT = 4;
    g.sfx.bossWarn();
  }
}
