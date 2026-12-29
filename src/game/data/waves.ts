// Die Wellen als Zahlen: alles, woran sich Länge, Dichte, Pausen und Belohnung einer Welle einstellen lassen. Durch
// die Welle führt die Regie (ai/director.ts), was in ihr kommt, sagen die Regeln (rules/) – hier steht nur, wie viel,
// wie schnell und wie lange.
//
// Eine Welle ist ein Level: sie hat ein festes Kontingent an Brut (`cost`, in Kosten: ein Ghul 1, ein Koloss 7),
// kommt in Schüben und ist geschafft, wenn das Kontingent gefallen ist. Danach ist Pause.
import type { EType } from './enemies';
import type { MutId } from './perks';

// ---------------------------------------------------------------- Umfang

/** Verlauf einer Welle: in welchen Schüben das Kontingent kommt */
export type ShapeId = 'steady' | 'surges' | 'swell' | 'rush';
/** share: Anteil am Kontingent, pace: Tempo des Nachschubs (Vielfaches), gap: Tal danach (s), in dem nichts nachkommt */
export interface Surge {
  share: number;
  pace: number;
  gap: number;
}
export const SHAPES: Record<ShapeId, Surge[]> = {
  /** stetig: ein kurzes Tal in der Mitte */
  steady: [
    { share: 0.5, pace: 1, gap: 4 },
    { share: 0.5, pace: 1, gap: 0 },
  ],
  /** Schübe: dreimal kräftig, dazwischen Luft */
  surges: [
    { share: 0.3, pace: 1.35, gap: 7 },
    { share: 0.33, pace: 1.35, gap: 7 },
    { share: 0.37, pace: 1.45, gap: 0 },
  ],
  /** anschwellend: beginnt sacht und endet im Gedränge */
  swell: [
    { share: 0.2, pace: 0.65, gap: 0 },
    { share: 0.35, pace: 1, gap: 4 },
    { share: 0.45, pace: 1.4, gap: 0 },
  ],
  /** kurz und heftig */
  rush: [
    { share: 0.5, pace: 1.7, gap: 6 },
    { share: 0.5, pace: 1.8, gap: 0 },
  ],
};

export interface WavePlan {
  /** Kontingent in Kosten der Brut (mal Nachschub des Schwierigkeitsgrads) */
  cost: number;
  /** Nachschub in Kosten je Sekunde – cost / rate ist ungefähr die Dauer der Welle (s) */
  rate: number;
  /** so viele Monster dürfen höchstens zugleich in der Arena sein, als Anteil von HEADS_MAX */
  room: number;
  shape: ShapeId;
}

/** Die ersten Wellen, von Hand gesetzt: kurz und sacht, dann länger und dichter */
const OPENING: WavePlan[] = [
  { cost: 14, rate: 0.4, room: 0.28, shape: 'steady' },
  { cost: 24, rate: 0.48, room: 0.39, shape: 'steady' },
  { cost: 36, rate: 0.6, room: 0.5, shape: 'swell' },
  { cost: 38, rate: 0.7, room: 0.58, shape: 'steady' },
  { cost: 72, rate: 0.8, room: 0.72, shape: 'surges' },
  { cost: 88, rate: 0.9, room: 0.84, shape: 'rush' },
  { cost: 108, rate: 1, room: 0.92, shape: 'swell' },
  { cost: 110, rate: 1.05, room: 1, shape: 'surges' },
];
/** Danach wächst jede Welle um diese Schritte, bis zur Grenze; der Verlauf wechselt reihum */
const LATE = { cost: 22, costMax: 420, rate: 0.09, rateMax: 2.6, shapes: ['steady', 'rush', 'swell', 'surges'] as ShapeId[] };

/** Der Plan einer Welle (ab 1). ramp: wie steil es nach den ersten Wellen weitergeht (Schwierigkeitsgrad) */
export function wavePlan(wave: number, ramp = 1): WavePlan {
  if (wave <= OPENING.length) return OPENING[Math.max(0, wave - 1)];
  const last = OPENING[OPENING.length - 1];
  const n = (wave - OPENING.length) * ramp;
  return { cost: Math.min(LATE.costMax, last.cost + LATE.cost * n), rate: Math.min(LATE.rateMax, last.rate + LATE.rate * n), room: 1, shape: LATE.shapes[(wave - OPENING.length - 1) % LATE.shapes.length] };
}

// ---------------------------------------------------------------- Gleichzeitig in der Arena

/**
 * Höchstzahl an Monstern, die zugleich in der Arena sind (mal Nachschub des Schwierigkeitsgrads) – in jeder Welle
 * dieselbe, gleich wie groß ihr Kontingent ist. Sie gilt für alles: Nachschub, Rotten, Beschworene, Brut aus Malen.
 */
export const HEADS_MAX = 18;
/**
 * Weite der Arena: 0 bis `from` begehbare Zellen, 1 ab `to` (Hölle), dazwischen nach Verdopplungen. In
 * der weitesten sind um `heads` mehr zugleich unterwegs, und die Brut tritt umso eher vor den Augen des Spielers an
 * (`look`: Gewicht der Blickrichtung) statt irgendwo in seinem Rücken.
 */
export const WIDE = { from: 650, to: 6000, heads: 0.4, look: 1.5 };
export const wideOf = (cells: number): number => Math.max(0, Math.min(1, Math.log(cells / WIDE.from) / Math.log(WIDE.to / WIDE.from)));
/** So viel Platz braucht eines (sonst 1): Kleinvieh die Hälfte, ein Marodeur so viel wie die beiden, die aus seiner Flasche kommen */
export const HEAD_OF: Partial<Record<EType, number>> = { skull: 0.5, imp: 0.5, bat: 0.5, marauder: 2, thief: 0 };
/** Eine Rotte zieht erst ein, wenn so viel Platz ist – so lange stockt der übrige Nachschub */
export const SQUAD_ROOM = 5;

/**
 * Druck: die Kosten aller Monster, die dem Spieler im Umkreis PRESS_R auf den Fersen sind. Liegt er über der Grenze
 * der Welle, hält die Regie den Nachschub zurück – wer bedrängt ist, bekommt nicht noch mehr auf den Hals. Die
 * Grenze wächst erst zügig (bis Welle KNEE), dann sacht.
 */
export const PRESS_R = 10;
export const PRESS = { base: 5, wave: 1.5, knee: 9, late: 1.2, max: 32 };
/** So viel darf in der ganzen Arena unterwegs sein (Vielfaches der Druckgrenze, in Kosten) ... */
export const FIELD_PER_PRESS = 1.9;
/** ... und so viel davon noch auf dem Weg zum Spieler: wer davonläuft, zieht kein Heer hinter sich her */
export const ROUTE_PER_PRESS = 1.2;
/** Sucht ein so großer Teil der Brut (in Kosten) noch nach dem Spieler, kommt nichts nach – höchstens so viele Sekunden */
export const LOST_HOLD = 0.4,
  LOST_HOLD_MAX = 10;

// ---------------------------------------------------------------- Ablauf (s)

/**
 * Ankunft: so lange (s) ist es still, ehe die erste Welle beginnt – Zeit, sich umzusehen. In den ersten ARRIVAL_NEW
 * Partien etwas länger: da steht dabei, wie man sich bewegt und woher die Brut kommt.
 */
export const ARRIVAL_TIME = 5,
  ARRIVAL_TIME_NEW = 8,
  ARRIVAL_NEW = 3;
/** Auftakt: so lange steht das Banner, ehe der Erste aus der Pforte tritt */
export const HERALD_TIME = 2.5;
/** Pause nach einer Welle – und nach einem Fürsten */
export const REST_TIME = 30,
  REST_TIME_LORD = 45;
/** Wer am Altar stehen bleibt (Umkreis, Sekunden), ruft die nächste Welle: sie kommt nach CALL_LEAD s – frühestens CALL_AFTER s nach Beginn der Pause */
export const CALL_REACH = 2.5,
  CALL_HOLD = 3,
  CALL_LEAD = 3,
  CALL_AFTER = 5;
/** Punkte je Sekunde Pause, auf die er damit verzichtet (mal Gier und Wellenwert) */
export const CALL_SCORE = 10;
/** Rufserie: je Welle, die man in Folge ruft, sind alle Punkte so viel mehr wert – bis zur Grenze. Wer die Pause ablaufen lässt, fängt von vorn an */
export const STREAK_SCORE = 0.05,
  STREAK_MAX = 0.5;
/** Steht niemand mehr und die Welle ist nicht im Tal, kommt nach so vielen Sekunden jemand nach – auch ohne Vorrat */
export const EMPTY_WAIT = 1.2;
/**
 * Der Nachschub folgt dem Spieler: ist weniger als `below` des Platzes belegt, fließt er rascher – je leerer, desto
 * mehr, bis zum `max`-Fachen. Wer schnell räumt, wartet nicht. Mit wenig Leben (unter dem Anteil `hp`) bleibt es beim
 * gewöhnlichen Tempo. Was so zusätzlich kommt, geht bis zum Anteil `grow` nicht vom Kontingent ab, sondern kommt
 * obendrauf: die Welle wächst mit, statt nur schneller vorbei zu sein. In den letzten `squad` Sekunden vor einer
 * Rotte ruht das: sie soll Platz finden.
 */
export const EAGER = { below: 0.8, max: 5, hp: 0.35, grow: 0.6, squad: 5 };
/** Vorrat, der sich höchstens anspart (Kosten): Grundwert + je Welle */
export const STOCK = { base: 5, wave: 0.5, max: 14 };

/** Die Letzten einer Welle: so viele stehen hell auf dem Radar, verlieren die Fährte nicht und kommen so viel schneller */
export const LAST_FEW = 3,
  LAST_SPEED = 1.35;
/** Fällt so lange (s) keiner von ihnen, tritt, wer außer Sicht ist, an einer Pforte beim Spieler neu an */
export const LAST_FETCH = 14;

// ---------------------------------------------------------------- Fürst

/** Jede so vielte Welle endet mit einem Fürsten: er kommt, wenn das Kontingent fast gefallen ist, und mit ihm fällt die Welle */
export const LORD_EVERY = 4;
export const lordWave = (wave: number): boolean => wave > 0 && wave % LORD_EVERY === 0;
/** Er erwacht, sobald nur noch so viel Platz belegt ist – oder so viele Sekunden, nachdem der Nachschub versiegt ist */
export const LORD_HEADS = 4,
  LORD_WAIT = 14;
/** So lange nach dem Banner erscheint er – Zeit, sich umzusehen */
export const LORD_DELAY = 2.6;
/**
 * Leben des ersten Fürsten, und so viel mehr hält jeder weitere aus (mal bossHp des Schwierigkeitsgrads). `acts`: Mit dem Relikt kämpft er
 * in drei Akten. Am Ende eines jeden entzieht er sich, und so lange (s) prallt alles an ihm ab: So überspringt keine Waffe einen,
 * wie weit sie auch gewachsen ist. Der letzte ist seine Raserei.
 */
export const LORD = { hp: 55, step: 100, acts: 1 },
  LORD_RELIC = { hp: 100, step: 222, acts: 3 },
  LORD_PROOF = 2.6;
/** So viel Zorn der Gruft bringt jeder gefallene Fürst (er macht die Brut härter, schneller, zahlreicher; siehe Game.wrath) */
export const WRATH_PER_LORD = 2;
/**
 * Sein Gefolge: Tempo und Platz gegenüber der Welle – beim ersten Fürsten wenig, bei jedem weiteren um `step` mehr,
 * bis `max` –, insgesamt höchstens `cost` vom Kontingent der Welle: danach steht er allein da und ruft nur noch
 * Irrlichter. Dazu die Druckgrenze (ab Welle 12 wächst sie je Welle um pressStep)
 */
export const ESCORT = { share: 0.22, step: 0.13, max: 0.6, cost: 0.6, press: 0.7, pressFrom: 12, pressStep: 0.011 };

// ---------------------------------------------------------------- Zugaben

/** Jede so vielte Welle steht unter einem Vorzeichen */
export const MUT_EVERY = 3;
/** So viel mehr (und dichter) kommt unter einem Vorzeichen: was beim ersten Treffer zerfällt, darf zahlreicher sein */
export const MUT_FLOW: Partial<Record<MutId, number>> = { brittle: 1.6, swarm: 1.2, fever: 1.2, powder: 1.3 };
/** Sonderwaffen: ab dieser Welle liegt in jeder eine bereit (s nach Beginn), ab ARM_MID_FROM nach dem ersten Schub noch eine */
export const ARM_FROM = 2,
  ARM_DELAY = 3.5,
  ARM_MID_FROM = 6;
/** Rotten: ab diesen Wellen ziehen eine, zwei, drei je Welle ein – die erste nach `first`, jede weitere nach `next` Sekunden */
export const SQUADS_AT = [5, 9, 14];
export const SQUAD_PAUSE = { first: [8, 16], next: [20, 30] } as const;
/** Der Langfinger kommt so viele Sekunden nach Beginn der Welle, und nach ihm frühestens so viele Wellen später wieder einer */
export const THIEF_DUE = [10, 30] as const,
  THIEF_EVERY = [2, 3] as const;
/**
 * Mit jeder Welle wird die Brut um so viel schneller (ab SPEED_KNEE um SPEED_LATE), aber nur bis SPEED_MAX: das Fußvolk
 * bleibt langsamer als der Spieler – davonlaufen muss sich lohnen. Schnell sind die, deren Art es ist: Irrlichter,
 * Häscher im Satz, Raserei, Glockenschlag, Hetzjagd.
 */
export const SPEED = 0.0125,
  SPEED_KNEE = 8,
  SPEED_LATE = 0.02,
  SPEED_MAX = 0.26;
/** Belohnung nach der Welle (und ehe ein Fürst erwacht): ein Herz je so viel fehlendem Leben, höchstens HEARTS_MAX (LORD_HEARTS) mal Beute des Schwierigkeitsgrads, aufgerundet – und jede POWER_EVERY-te bringt eine Kraftgabe */
export const HEART_PER = 20,
  HEARTS_MAX = 2,
  LORD_HEARTS = 1,
  POWER_EVERY = 2;

// ---------------------------------------------------------------- Das Ende

/**
 * So viele Wellen hat eine Arena (ArenaDef.waves kann es anders sagen). Am besten ein Vielfaches von LORD_EVERY: dann fällt
 * am Ende ein Fürst, und mit ihm zerfällt, was noch steht. Zwölf dauern rund zwanzig Minuten – länger wird es nur noch
 * voller, neue Arten kommen keine mehr.
 */
export const WAVES = 3 * LORD_EVERY;
/** Bezwungen: so viel (Anteil am Punktestand) gibt es obendrauf – der letzte Fürst bringt dafür keinen Segen mehr */
export const WON_SCORE = 0.1;

// ---------------------------------------------------------------- Freischaltung

/** Mit dieser Welle ist der zweite Fürst besiegt: wer sie schafft, öffnet die nächste Arena (ArenaDef.unlockWave) */
export const UNLOCK_WAVE = 2 * LORD_EVERY;
