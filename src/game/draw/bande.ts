// Die Bande im Bild (die Bilder selbst: art/schuetze.ts, art/schlaeger.ts, art/soeldner.ts, art/gardist.ts, art/brecher.ts) –
// und aus der Brut Ghul, Koloss, Rippenmaul, Speier, Blähling, Irrlicht, Häscher, Wicht, Feuerteufel, Blutschwinge, Wiedergänger, Schinder, Glöckner, Klageweib, Basilisk, Alb, Schemen, Unke, Gerippe und die neun Fürsten (art/ghul.ts, art/koloss.ts, art/rippenmaul.ts, art/speier.ts, art/blaehling.ts, art/irrlicht.ts, art/haescher.ts, art/wicht.ts, art/feuerteufel.ts, art/blutschwinge.ts, art/wiedergaenger.ts, art/schinder.ts, art/gloeckner.ts, art/klageweib.ts, art/basilisk.ts, art/alb.ts, art/schemen.ts, art/unke.ts, art/gerippe.ts, art/fuerst.ts), die genauso gezeichnet sind. Hier steht, welches davon
// einer gerade zeigt: wohin er schaut, in welchem Gang er läuft und in welcher Phase der Schritt ist, wie er ausholt,
// zuschlägt, anlegt, feuert, durchlädt, getroffen wird – und wie er fällt.
//
// Alles hier ist nur Schau: das Verhalten steht in ai/gang.ts (Schläger, Ghul, Koloss, Speier, Blähling, Irrlicht, Wicht und Wiedergänger: ai/foot.ts, das Rippenmaul: ai/maw.ts, der Häscher: ai/leaper.ts, der Feuerteufel: ai/pyro.ts, die Blutschwinge: ai/bat.ts, der Schinder: ai/flayer.ts, der Glöckner: ai/ringer.ts, das Klageweib: ai/banshee.ts, der Basilisk: ai/basilisk.ts, der Alb: ai/alb.ts, der Schemen: ai/wraith.ts, die Unke: ai/toad.ts, das Gerippe: ai/rattler.ts, die Fürsten: ai/lord.ts), und gewürfelt wird aus dem Keim
// der Figur, nicht mit Math.random – eine Partie verläuft mit und ohne diese Bilder gleich.
//
// Von außen: Gang.tick() ruft animate() und stir(), Gang.falls() legt einen Toten ab, drawBrood() fragt nach Bild (look)
// und stellt es auf (put); Game.draw() zeichnet die Toten (drawBodies).
import type { Enemy, Glob, Shot } from '../entities';
import type { Game } from '../game';
import type { Camera, Renderer, RGB } from '../../gfx/renderer';
import { angDiff, clamp } from '../../core/util';
import { ALB, DREAMS } from '../../art/alb';
import { BASILISK, SLANT } from '../../art/basilisk';
import { BLAEHLING, SCORCH } from '../../art/blaehling';
import { BLUTSCHWINGE } from '../../art/blutschwinge';
import { BRECHER } from '../../art/brecher';
import { FEUERTEUFEL } from '../../art/feuerteufel';
import { FLASCHENTEUFEL } from '../../art/flaschenteufel';
import { FUERST, KINDS, OIL } from '../../art/fuerst';
import { GARDIST } from '../../art/gardist';
import { GERIPPE } from '../../art/gerippe';
import { poolSprite, SCALE, type Figur, type Frame, type MoveName } from '../../art/figur';
import { GHUL } from '../../art/ghul';
import { HAESCHER } from '../../art/haescher';
import { IRRLICHT, WAX } from '../../art/irrlicht';
import { KOLOSS } from '../../art/koloss';
import { MARODEUR } from '../../art/marodeur';
import { RIPPENMAUL } from '../../art/rippenmaul';
import { ASLANT, SCHEMEN } from '../../art/schemen';
import { SCHINDER } from '../../art/schinder';
import { GLOECKNER } from '../../art/gloeckner';
import { KLAGEWEIB, TEARS } from '../../art/klageweib';
import { SCHLAEGER } from '../../art/schlaeger';
import { SCHUETZE } from '../../art/schuetze';
import { SOELDNER } from '../../art/soeldner';
import { SLIME, SPEIER } from '../../art/speier';
import { BROTH, UNKE } from '../../art/unke';
import { HOOK_WINDUP } from '../ai/flayer';
import { ACT_BLINK, ACT_FAN, ACT_RING, ACT_SUMMON, BLINK_TIME, BOSS_RAGE } from '../ai/lord';
import { ACT_CHOKE, MAW_OPEN } from '../ai/maw';
import { FADE_TIME } from '../ai/wraith';
import { WICHT } from '../../art/wicht';
import { WIEDERGAENGER } from '../../art/wiedergaenger';
import { DOWN_STIR, DOWN_TIME } from '../ai/foot';
import { S_CHASE, S_DOWN, S_FADE, S_LEAP, S_RECOVER, S_SPAWN, S_WINDUP, WHITE } from '../common';
import { alarm, clasp, clunk, dentures, enfold, evaporate, knives, plummet, slump, tick, unfold, wideAwake, yawn } from '../../klang/alb';
import { bones, clapShut, coils, lastHiss, petrify, rivets, rubble, shutters, slither } from '../../klang/basilisk';
import { clonk, slosh, splat, swell, uncork } from '../../klang/blaehling';
import { flop, gulp, ruffle, scrape, spill, stick } from '../../klang/blutschwinge';
import { cackle, collapse, engulf, ram, smother, splinter, whoosh } from '../../klang/feuerteufel';
import { absolved, bellow, chainPull, gulped, hoofbeat, hornbreak, invoke, quake, shroud, snort, summoned, sundered, toppled, unearthed, wailing } from '../../klang/fuerst';
import { hiss, rip, snap } from '../../klang/ghul';
import { clang, clap, clatter, clink, yelp } from '../../klang/haescher';
import { burrow, cleave, creak, nip, tumble } from '../../klang/wicht';
import { chatter, rattle, snuff } from '../../klang/irrlicht';
import { groan, slam, twang } from '../../klang/koloss';
import { chime, clack, confetti, empty, jingle, severed, spinDown, splitMask, stroke, unmask, unstitch } from '../../klang/schemen';
import { flay, growl, heave, lash, lodge, rump, spatter, trawl, whet } from '../../klang/schinder';
import { caw, knell, plink, shatter, strike, sway, topple, tug, wheeze, wreckage, yokeBreak } from '../../klang/gloeckner';
import { dissolve, drape, implode, lament, phial, sob, swirl, unhinge, unveil } from '../../klang/klageweib';
import { crack, crumble, gurgle, knock } from '../../klang/speier';
import { chorus, deflate, gold, hatch, plop, pop as burstSac, pry, slap, uncrown, unk } from '../../klang/unke';
import { bash, clank, drag, fade, grate, toll } from '../../klang/wiedergaenger';
import { JOB_STAB } from '../ai/marauder';
import { echo, guise as posture, land, march, stand as display, topple as crumple } from './gerippe';
import { caper, drill, guise, smash, stand, thud, topple as buckle, turnOf } from './marodeur';

/** Wer wen gibt */
export const CAST: Partial<Record<Enemy['type'], Figur>> = { thug: SCHLAEGER, gunner: SCHUETZE, merc: SOELDNER, trooper: GARDIST, heavy: BRECHER, grunt: GHUL, brute: KOLOSS, maw: RIPPENMAUL, spitter: SPEIER, bloater: BLAEHLING, skull: IRRLICHT, leaper: HAESCHER, imp: WICHT, pyro: FEUERTEUFEL, bat: BLUTSCHWINGE, revenant: WIEDERGAENGER, flayer: SCHINDER, ringer: GLOECKNER, banshee: KLAGEWEIB, basilisk: BASILISK, alb: ALB, wraith: SCHEMEN, toad: UNKE, marauder: MARODEUR, familiar: FLASCHENTEUFEL, rattler: GERIPPE, lord: FUERST };

/** Wie einer dieser Männer gerade dasteht */
export interface Figure {
  /** Blickrichtung in der Welt (Bogenmaß) */
  yaw: number;
  /** Phase des Schritts (ganze Zahlen = ganze Schrittpaare) und in welchem Gang er ist */
  ph: number;
  gait: MoveName | '';
  /** Ort und geglättetes Tempo des letzten Bilds */
  px: number;
  pz: number;
  pace: number;
  /** eben getroffen: Restzeit, wo – und das Aufblitzen, an dem man es merkt */
  hurtT: number;
  hurtK: number;
  flash: number;
  /** so viele Schüsse hat er abgegeben, so oft ausgeholt (Schläger, Koloss und Rippenmaul wechseln ab: von oben, von der Seite – der Ghul: Klauen, Zähne; Wiedergänger, Schinder und Alb haben drei Schläge; das Klageweib breitet die Arme aus oder krümmt sich; der Basilisk richtet sich auf oder duckt sich) */
  shots: number;
  blows: number;
  /** sein Zustand im letzten Bild – und ob die Flinte schon durchgeladen ist */
  was: number;
  pumped: boolean;
  /** Söldner und Gardist: so weit sind sie mit dem Nachladen (CUES); Irrlicht: so weit reißt es den Rachen auf (1..3, 0 = zu). Der Söldner: der Hut ist weg (und die Weste hin), seine Zigarre. bare auch: dem Ghul fehlt ein Arm, dem Rippenmaul ein Horn, dem Speier ein Flügel, dem Blähling der Spund, dem Feuerteufel das Ende seines Pfahls (dem Wicht fehlt nichts: es ist seine zweite Wuchsform; dem Wiedergänger sitzt der Kopf nicht mehr auf dem Hals; die Blutschwinge ist satt; dem Schinder hat es den Balg vom Rücken gerissen; dem Glöckner ist die Glocke auf den Kopf gefallen; dem Klageweib hat es Schleier und Kinnbinde abgerissen; dem Basilisken das Eisen von den Augen, dem Alb die Schlafmütze, dem Gerippe den Unterkiefer) */
  cue: number;
  bare: boolean;
  puff: number;
  /** Streife eines Postens: sein Platz, das Ziel und wie lange er dort noch steht (Speier und Irrlicht: turns = 1: sie legen sich nach rechts; Häscher: turns = 1: er sieht im Traben nach links; Feuerteufel, Blutschwinge, Wiedergänger, Schinder, Glöckner, Klageweib, Basilisk und Alb: turns = 1: der Spieler ist rechts von ihnen; Schemen: turns = welches Gesicht er trägt) */
  hx: number;
  hz: number;
  tx: number;
  tz: number;
  wait: number;
  turns: number;
  /** Feuerteufel: der Drehsprung (Wiedergänger und Schinder: der Wirbel; Klageweib: der Totentanz; Basilisk und Gerippe: er wirft sich herum; Alb: er schlägt sich in seinen Mantel und ist weg) – so lange dreht er sich schon (unter 0: gar nicht), von diesem Blick aus und so weit. Und läuft er gerade davon (Schinder: dreht er sich, um den Haken zu werfen; Gerippe: ist der Spieler rechts von ihm)? */
  whirl: number;
  from: number;
  sweep: number;
  flees: boolean;
  /** ... und will er einen Freudensprung machen, sobald er weitertanzt? */
  glee: boolean;
  /** Schemen: wheel = so lange hängt er schon auf der Stelle. Blutschwinge: so herum kreiste sie zuletzt (0 = noch gar nicht), und wann sie wieder Lust auf einen Überschlag hat. Gerippe: so herum lief es zuletzt */
  wheel: number;
  whim: number;
  /** Unke: chain = so speit sie diesmal (SPITS), rump = so lange schüttelt sie sich schon, weil ihr die Krone abgerissen ist. Schinder: was seine Kette macht (HAUL) – und wie lange er schon auf dem Hosenboden sitzt, weil sie ihm gerissen ist (unter 0: gar nicht), von wie vielen Sekunden. Der Glöckner: rump = so lange zerrt er schon an der Glocke, die ihm über den Kopf gefallen ist, und das Klageweib verbirgt schon so lange ihr Gesicht, der Basilisk windet sich schon so lange, weil ihm das Eisen abgeplatzt ist, und der Alb fasst sich schon so lange an den Kopf, weil die Mütze fort ist */
  /** Fürst: turns = der wievielte der neun, flees = der Spieler steht rechts von ihm, chain = so zaubert er gerade (SPELLS), sits = so lange holt er dazu aus, glee = es folgt noch ein Schlag (oder der Strahl brennt), shots = der wievielte war das, rump = so lange tobt er schon, weil ihm das Horn gebrochen ist, wheel = 1: das hat er noch vor, wait = vor dieser Zeit reißt ihn kein Treffer mehr herum */
  chain: number;
  rump: number;
  sits: number;
  /** nur im Zoo: führt diese Bewegung vor */
  demo: MoveName | '';
}

/** Ein Toter: er fällt, bleibt eine Weile liegen und verblasst dann */
export interface Body {
  who: Figur;
  x: number;
  y: number;
  z: number;
  vx: number;
  vz: number;
  /** Blutschwinge: so schnell steigt oder fällt sie, und so hoch liegt der Boden unter ihr */
  vy?: number;
  floor?: number;
  yaw: number;
  move: MoveName;
  t: number;
  seed: number;
  /** ist er schon aufgeschlagen? */
  down: boolean;
  /** ab wann er verblasst (sonst LIE): in der Glut bleibt keiner lange liegen */
  end?: number;
  /** er liegt in der Glut */
  burnt?: boolean;
  /** der Grabstein des Kolosses (der Kopf des Speiers) ist schon aufgeschlagen, die Kerze des Irrlichts ausgegangen */
  rang?: boolean;
  /** er fiel schon angeschlagen: was ihm da fehlte, fehlt ihm auch als Totem */
  worn?: boolean;
  /** Schemen: welches seiner Gesichter er trug */
  face?: number;
}

/** So lange liegt ein Toter, so lange verblasst er; liegen mehr als so viele herum, verblassen die ältesten vor der Zeit */
const LIE = 22,
  FADE = 1.6,
  BODIES = 24;
/** Ghule, Speier, Blählinge, Häscher, Feuerteufel und Wiedergänger kommen in Scharen: sie liegen kürzer, und der Arm, den einer verloren hat, noch kürzer */
const GHOUL_LIE = 8,
  ARM_LIE = 5;
/** ... und vom Irrlicht, das zu viert und zu sechst kommt, bleibt nur so lange etwas, bis die Kerze aus ist (was dem Spieler vor den Füßen zersprang, verdeckt ihm noch kürzer den Boden) */
const WISP_LIE = 3.4,
  BITE_LIE = 0.3;
/** ... und die Wichte kommen zu fünft und zu acht: da muss der Boden schnell wieder frei sein */
const IMP_LIE = 4.2,
  /** ... und wer ihm vor die Füße fällt, noch schneller */
  UNDERFOOT = 1.5;
/** ... und der Fassreifen, der einem Koloss gesprungen ist, der Flügel, der einem Speier abgebrochen ist, der Spund eines Blählings, der Maulkorb eines Häschers, das brennende Ende eines Pfahls */
const HOOP_LIE = 12,
  WING_LIE = 9,
  BUNG_LIE = 9,
  CAGE_LIE = 9,
  BRAND_LIE = 6;
/** ... und Harnisch und Schild des Wiedergängers, der ohne sie aufgestanden ist */
const GEAR_LIE = 7;
/** ... und der Balg des Schinders */
const PELT_LIE = 11;
/** ... und das Dach des Glöckners, und er selbst mit allem, was von seinem Turm übrig ist: das nimmt viel Platz weg */
const ROOF_LIE = 12;
/** ... und das Klageweib in seinem weiten Hemd – und von dem, was sich in Tränen auflöst, bleibt nur eine Pfütze, die trocknet */
const GOWN_LIE = 12,
  TEAR_LIE = 6;
/** ... und so viel Schlange nimmt ebenso viel Platz weg; das Eisen, das sie vor den Augen hatte, liegt kürzer */
const SNAKE_LIE = 12,
  IRON_LIE = 9;
/** ... und der Alb: wo er in seinen eigenen Mantel gefallen ist (oder sich aufgelöst hat), schließt sich die Stelle bald wieder */
const DREAM_LIE = 11,
  GONE_LIE = 7,
  CAP_LIE = 8;
/** ... und das leere Kostüm des Schemens – und die halbe Maske, die ihm abgesprungen ist */
const COSTUME_LIE = 10,
  MASK_LIE = 8;
/** ... und die Unke, breit wie sie daliegt; ihre Krone und was aus den Waben fiel, liegen kürzer */
const TOAD_LIE = 10,
  CROWN_LIE = 7;
/** ... und der Marodeur mit allem, was von seiner Flasche übrig ist; die beiden daraus sind klein und bald eingetrocknet */
const SOLDIER_LIE = 10,
  BOTTLED_LIE = 5;
/** ... und vom Gerippe bleiben Knochen und eine Waffe: das liegt nicht im Weg, aber es kommen viele */
const BONES_LIE = 9;
/** ... und ein Fürst: der liegt da, wie er geherrscht hat, und nimmt sehr viel Platz weg; Horn und Krone liegen kürzer */
const LORD_LIE = 16,
  HORN_LIE = 12;
/** ... und Blutschwingen kommen zu fünft und zu neunt (gerechnet vom Schuss an, der sie herunterholt) */
const BAT_LIE = 5.5;
/** Im Sterben: Bilder je Sekunde, das Bild, in dem er aufschlägt, und wo die Lache liegt (so weit vor seinem Fußpunkt) */
interface Fall {
  fps: number;
  hit: number;
  pool: number;
  /** Koloss: in diesem Bild schlägt sein Grabstein auf, so weit vor (und links von) seinem Fußpunkt; Speier: ebenso der Kopf; Wiedergänger: ebenso der Helm; Glöckner: ebenso die Glocke (todS: da schwingt sie aus); Klageweib: in diesem Bild zerfließt sie (todS), ist sie fort (todM); Basilisk: ebenso der Kopf (todK), birst der Stein (todM); Alb: in diesem Bild ist er fort (todM), fällt der Wecker (todD); Irrlicht: in diesem Bild geht die Kerze aus; Feuerteufel: in diesem Bild zerfällt er (todK, todM), geht er aus (todR, todS) */
  stone?: [number, number, number];
  /** Feuerteufel: von diesem Bild an so viele in Schleife, so viele Sekunden lang – dann erst die übrigen */
  burn?: [number, number, number];
  /** Blutschwinge: solange sie noch fällt, laufen von diesem Bild an so viele im Kreis; schlägt sie auf, geht es bei `hit` weiter */
  air?: [number, number];
}
const FALLS: Record<string, Partial<Record<MoveName, Fall>>> = {
  sz: {
    todR: { fps: 14, hit: 5, pool: -0.42 },
    todK: { fps: 11, hit: 8, pool: 0.22 },
    todD: { fps: 13, hit: 7, pool: -0.18 },
    todX: { fps: 14, hit: 8, pool: -0.2 },
  },
  sl: {
    todR: { fps: 15, hit: 5, pool: -0.24 },
    todS: { fps: 14, hit: 3, pool: 0.4 },
    todD: { fps: 13, hit: 7, pool: -0.18 },
    todX: { fps: 14, hit: 8, pool: -0.2 },
  },
  // (er steht noch einmal stramm, dann kippt er um)
  gd: {
    todR: { fps: 13, hit: 5, pool: -0.4 },
    todK: { fps: 8.5, hit: 10, pool: -0.6 },
    todD: { fps: 13, hit: 7, pool: -0.18 },
    todX: { fps: 14, hit: 8, pool: -0.2 },
  },
  // (sein Hut fliegt für sich)
  sd: {
    todR: { fps: 13, hit: 6, pool: -0.44 },
    todK: { fps: 9, hit: 11, pool: 0.3 },
    todD: { fps: 12, hit: 7, pool: -0.18 },
    todX: { fps: 14, hit: 8, pool: -0.2 },
    hut: { fps: 11, hit: 7, pool: 0 },
  },
  // alles an ihm braucht länger
  br: {
    todR: { fps: 12, hit: 7, pool: -0.7 },
    todK: { fps: 9.5, hit: 11, pool: 0.34 },
    todX: { fps: 12, hit: 6, pool: -0.8 },
  },
  // (todM: der Kopf ist ab, und er läuft noch drei Schritte; todX: es reißt ihn in der Mitte durch; hut: sein Arm)
  gh: {
    todR: { fps: 14, hit: 6, pool: -0.42 },
    todK: { fps: 10, hit: 9, pool: 0.3 },
    todS: { fps: 13, hit: 4, pool: 0.34 },
    todD: { fps: 13, hit: 7, pool: -0.18 },
    todX: { fps: 13, hit: 8, pool: -0.2 },
    todM: { fps: 12, hit: 13, pool: 0.3 },
    hut: { fps: 13, hit: 6, pool: 0 },
  },
  // (todM: im Ausholen erwischt – der Stein fällt ihm auf den eigenen Schädel; hut: ein Fassreifen)
  ko: {
    todR: { fps: 11, hit: 6, pool: -0.7, stone: [9, -1.15, 0.35] },
    todK: { fps: 9, hit: 10, pool: 0.4, stone: [3, 0.35, -0.45] },
    todM: { fps: 10, hit: 12, pool: 0.45, stone: [4, 0.1, 0] },
    todX: { fps: 12, hit: 6, pool: -0.7, stone: [7, -0.2, -0.8] },
    hut: { fps: 14, hit: 6, pool: 0 },
  },
  // (todM: mit offener Brust erwischt – es zerreißt sie ihm, er sackt auf die Knie und kippt nach hinten)
  rm: {
    todR: { fps: 13, hit: 6, pool: -0.55 },
    todK: { fps: 10, hit: 9, pool: 0.3 },
    todD: { fps: 12, hit: 7, pool: -0.18 },
    todX: { fps: 13, hit: 8, pool: -0.25 },
    todM: { fps: 11, hit: 11, pool: -0.5 },
  },
  // (alle fallen aus der Luft; todK: er landet auf seinem Sims, dann bricht der Kopf ab; todR: er zerschellt; todM: in der Kehle geplatzt; hut: ein Flügel)
  sp: {
    todR: { fps: 13, hit: 4, pool: -0.3, stone: [9, -0.2, -0.3] },
    todK: { fps: 12, hit: 4, pool: 0.12, stone: [13, 0.35, -0.05] },
    todM: { fps: 12, hit: 6, pool: 0.05, stone: [9, 0.3, -0.35] },
    todX: { fps: 14, hit: 8, pool: 0 },
    hut: { fps: 13, hit: 7, pool: 0 },
  },
  // (er platzt immer, und der Knall kommt nach 0,1 s: im zweiten Bild fliegt alles davon. todK: die Beine stehen noch eine Weile; todR: er
  // plumpst auf den Hosenboden; todM: nur die Sandalen bleiben stehen, die Kutte segelt herunter; hut: der Spund)
  bl: {
    todK: { fps: 12, hit: 11, pool: 0 },
    todR: { fps: 13, hit: 5, pool: -0.2 },
    todM: { fps: 12, hit: 12, pool: 0 },
    todX: { fps: 13, hit: 8, pool: 0 },
    hut: { fps: 14, hit: 6, pool: 0 },
  },
  // (auch es fällt aus der Luft; todK: es landet aufrecht, und die Kerze brennt noch eine Weile; todR: der Schädel ist gespalten; todD: es rollt aus)
  ir: {
    todK: { fps: 12, hit: 5, pool: 0, stone: [26, 0, 0] },
    todR: { fps: 14, hit: 8, pool: 0 },
    todD: { fps: 14, hit: 5, pool: 0 },
    todX: { fps: 14, hit: 9, pool: 0 },
  },
  // (todM: mitten im Satz erwischt; todS: im Lauf, er überschlägt sich über den eigenen Kopf; hut: der Maulkorb)
  ha: {
    todR: { fps: 14, hit: 6, pool: -0.3 },
    todK: { fps: 10, hit: 10, pool: 0.05 },
    todS: { fps: 14, hit: 7, pool: 0.3 },
    todM: { fps: 14, hit: 6, pool: 0.1 },
    todX: { fps: 14, hit: 8, pool: -0.6 },
    hut: { fps: 15, hit: 6, pool: 0 },
  },
  // (todR: der Länge nach gespalten; todK: er bohrt sich zurück in die Erde; todS: er kugelt davon; todX: in Scheiben)
  wi: {
    todR: { fps: 15, hit: 6, pool: 0 },
    todK: { fps: 14, hit: 5, pool: 0 },
    todS: { fps: 15, hit: 4, pool: 0 },
    todX: { fps: 14, hit: 8, pool: 0 },
  },
  // (todR: er hängt wieder am Pfahl; todK: er geht aus und zerfällt; todS: lang hingeschlagen, auf seinem Rücken brennt es weiter; todM: der
  // eigene Feuerball; hut: das Ende des Pfahls)
  ft: {
    todR: { fps: 13, hit: 4, pool: -0.1, burn: [7, 8, 2.6], stone: [42, 0, 0] },
    todK: { fps: 10, hit: 2, pool: 0, stone: [12, 0, 0] },
    todS: { fps: 14, hit: 4, pool: 0.4, burn: [10, 8, 2.8], stone: [50, 0, 0] },
    todM: { fps: 11, hit: 9, pool: 0, stone: [13, 0, 0] },
    todX: { fps: 13, hit: 9, pool: 0 },
    hut: { fps: 14, hit: 6, pool: 0, burn: [8, 8, 2] },
  },
  // (alle fallen aus der Luft, so tief es eben ist. todR: auf den Rücken; todK: ein Flügel ist hin, unten kriecht sie noch; todD: sie wickelt sich
  // ein und bleibt kopfüber stecken; todM: im Sturz erwischt, sie pflügt durch den Staub; todS: satt – sie platzt; todX: die Flügel sind ab)
  bs: {
    todR: { fps: 13, hit: 5, pool: 0, air: [1, 4] },
    todK: { fps: 12, hit: 9, pool: 0.2, air: [1, 8] },
    todD: { fps: 13, hit: 5, pool: 0, air: [1, 4] },
    todM: { fps: 14, hit: 3, pool: 0.25, air: [1, 2] },
    todS: { fps: 13, hit: 9, pool: 0, air: [3, 6] },
    todX: { fps: 13, hit: 8, pool: 0, air: [4, 4] },
  },
  // (todK: er kniet an seinem Schwert nieder und bleibt so, nur der Helm rollt davon; todM: sein Gebein wird zerschlagen, ehe er wieder aufsteht;
  // hut: was er liegen lässt, wenn er aufsteht)
  wg: {
    todR: { fps: 13, hit: 6, pool: -0.4 },
    todK: { fps: 10, hit: 4, pool: 0, stone: [13, 0.32, 0.18] },
    todS: { fps: 13, hit: 4, pool: 0.4 },
    todD: { fps: 13, hit: 7, pool: -0.18 },
    todX: { fps: 15, hit: 9, pool: 0 },
    todM: { fps: 15, hit: 6, pool: 0 },
    hut: { fps: 12, hit: 4, pool: 0 },
  },
  // (todM: im Schwung erwischt, die eigene Kette wickelt ihn ein; todS: beim Einholen (oder er saß schon): er sackt über seinem Beil zusammen;
  // todX: er platzt, die Beine stehen noch; stone: das Beil fährt in den Boden; hut: der Balg)
  si: {
    todR: { fps: 11, hit: 6, pool: -0.6, stone: [8, -0.96, -0.52] },
    todK: { fps: 9.5, hit: 10, pool: 0.4 },
    todM: { fps: 12, hit: 11, pool: 0.2 },
    todS: { fps: 9.5, hit: 4, pool: -0.1 },
    todX: { fps: 13, hit: 8, pool: 0, stone: [11, 0.4, -0.9] },
    hut: { fps: 11, hit: 9, pool: 0 },
  },
  // (todS: er setzt sich unter sein eigenes Dach, und die Krähe bleibt; todK: das Dach begräbt ihn, die Glocke rollt davon; todR: die Last reißt
  // ihn herum; todM: mitten im Läuten – sie kommt auf ihm herunter; todD: ... und hat er sie auf dem Kopf, zerspringt sie; hut: Dach und Balken)
  gn: {
    todR: { fps: 11, hit: 6, pool: -0.1, stone: [7, -0.4, -0.55] },
    todK: { fps: 9.5, hit: 9, pool: 0.1, stone: [10, 0.62, 0.1] },
    todS: { fps: 8.5, hit: 3, pool: -0.1, stone: [6, 0, 0] },
    todM: { fps: 10.5, hit: 6, pool: -0.3, stone: [8, -0.56, 0] },
    todD: { fps: 9, hit: 10, pool: -0.3 },
    todX: { fps: 13, hit: 8, pool: 0, stone: [10, 0.6, 0.3] },
    hut: { fps: 12, hit: 7, pool: 0 },
  },
  // (todR: sie sinkt auf den Rücken und faltet die Hände; todK: sie kniet nieder, und das Haar deckt sie zu; todD: sie dreht sich in ihr Hemd ein;
  // todS: sie zerfließt; todM: mitten im Luftholen – es zieht sie selbst hinein; hut: der Schleier, er schwebt wie eine Qualle herab)
  kw: {
    todR: { fps: 10, hit: 7, pool: -0.35 },
    todK: { fps: 9.5, hit: 4, pool: 0.05 },
    todD: { fps: 10.5, hit: 7, pool: 0 },
    todS: { fps: 9, hit: 9, pool: 0, stone: [2, 0, 0] },
    todM: { fps: 12, hit: 9, pool: 0, stone: [7, 0, 0] },
    todX: { fps: 13, hit: 8, pool: 0 },
    hut: { fps: 7, hit: 9, pool: 0 },
  },
  // (todR: hintenüber, der Bauch kommt nach oben; todK: der Kopf ist ab, und der Leib hat es noch nicht gemerkt; todD: er verknotet sich; todS: im
  // Gleiten schlägt er lang hin; todM: mitten im Starren – er wird zu Stein und birst; hut: Klappen und Band)
  ba: {
    todR: { fps: 12, hit: 6, pool: -0.5 },
    todK: { fps: 11, hit: 10, pool: 0.15, stone: [9, 0.45, 0.7] },
    todD: { fps: 11, hit: 7, pool: 0.1 },
    todS: { fps: 13, hit: 4, pool: 0.3 },
    todM: { fps: 12, hit: 13, pool: 0, stone: [8, 0, 0] },
    todX: { fps: 14, hit: 8, pool: 0 },
    hut: { fps: 13, hit: 9, pool: 0 },
  },
  // (todR: rücklings auf den eigenen Mantel, unter ihm die Sterne; todK: er sieht auf die Uhr, rollt sich zusammen und deckt sich zu; todD: er
  // wickelt sich in den Mantel, und dann ist keiner mehr darin; todS: im Schleichen tritt er auf den Saum und fällt in seinen eigenen Mantel;
  // todM: im Ausholen – er löst sich auf, nur das Grinsen bleibt noch eine Weile in der Luft stehen; hut: die Schlafmütze)
  al: {
    todR: { fps: 12, hit: 6, pool: -0.3 },
    todK: { fps: 9.5, hit: 7, pool: 0 },
    todD: { fps: 11, hit: 7, pool: 0, stone: [10, 0.3, 0.3] },
    todS: { fps: 12, hit: 14, pool: 0, stone: [2, 0, 0] },
    todM: { fps: 11, hit: 16, pool: 0, stone: [5, 0, 0] },
    todX: { fps: 13, hit: 9, pool: 0 },
    hut: { fps: 13, hit: 9, pool: 0 },
  },
  // (Blut hat er keins. todR: die Maske fliegt ihm vom Gesicht, er tastet danach, aber da ist keins; todK: eine letzte Verbeugung, er legt sie vor sich
  // hin; todD: er dreht sich, bis er aus den Nähten geht, und die Maske kreiselt; todS: unter der Maske ist noch eine, und noch eine; todM: im
  // Ausholen – als hätte einer die Fäden durchgeschnitten; stone: in diesem Bild ist die (erste) Maske unten; hut: die halbe Maske und zwei Federn)
  sc: {
    todR: { fps: 11.5, hit: 9, pool: 0, stone: [8, 0, 0] },
    todK: { fps: 9.5, hit: 10, pool: 0, stone: [8, 0, 0] },
    todD: { fps: 12, hit: 9, pool: 0, stone: [7, 0, 0] },
    todS: { fps: 10.5, hit: 13, pool: 0, stone: [8, 0, 0] },
    todM: { fps: 11, hit: 8, pool: 0, stone: [7, 0, 0] },
    todX: { fps: 13, hit: 8, pool: 0 },
    hut: { fps: 12, hit: 8, pool: 0 },
  },
  // (todR: rücklings, der Bauch leuchtet wie Glut; todK: ihr geht die Luft aus; todS: mitten im Satz – ein Bauchklatscher; todM: im Hochholen – der
  // Kehlsack platzt, und heraus fallen die goldene Kugel und die, die nach ihr gesucht hat; todD: die Brut schlüpft und kriecht davon; stone: da
  // fällt die Kugel, da schlüpft der Erste, da landet die Krone; hut: Krone und Köpfchen)
  un: {
    todR: { fps: 12, hit: 5, pool: -0.35 },
    todK: { fps: 8.5, hit: 4, pool: 0.05 },
    todS: { fps: 12, hit: 4, pool: 0.3 },
    todM: { fps: 10.5, hit: 8, pool: 0.25, stone: [5, 0, 0] },
    todD: { fps: 9, hit: 9, pool: 0, stone: [2, 0, 0] },
    todX: { fps: 13, hit: 8, pool: 0, stone: [10, 0, 0] },
    hut: { fps: 13, hit: 5, pool: 0, stone: [10, 0, 0] },
  },
  // (Anderthalb Sekunden lang zerbirst um ihn die Luft, dann kommt der große Schlag: lord.dying. Genau dann liegt er da, ist er verschluckt, schließt sich
  // über ihm der Boden. todR: er fällt um wie ein Baum, und das Gesicht lächelt; todK: es frisst ihn auf, übrig bleiben Krone und Gebiss; todD: die
  // unter der Erde holen ihn; todM: mitten im Zauber – es zerreißt ihn quer durch das Gesicht; stone: da lächelt es, da schluckt es, da ist der Boden
  // zu, da reißt es; hut: Horn und Krone, stone: da kommt sie zur Ruhe)
  fu: {
    todR: { fps: 7, hit: 8, pool: -0.5, stone: [13, 0, 0] },
    todK: { fps: 10, hit: 15, pool: 0.1, stone: [3, 0, 0] },
    todD: { fps: 14, hit: 21, pool: 0, stone: [6, 0, 0] },
    todM: { fps: 9, hit: 9, pool: -0.3, stone: [3, 0, 0] },
    todX: { fps: 11, hit: 8, pool: 0 },
    hut: { fps: 14, hit: 7, pool: 0, stone: [15, 0, 0] },
  },
  // (stone: da zerbricht die Flasche auf seinem Rücken – 0,42 s nach dem Schuss, denn dann springen die beiden heraus: BREAK_TIME in ai/marauder.ts.
  // todR: er kracht darauf; todK: er kniet sich an seiner Muskete nieder; todD: im Drehen geht der Schuss noch los; todM: das Papier ist fällig, sie
  // holen ihn, und nur der Helm bleibt; todX: die zwölf Apostel, einer nach dem anderen; hut: der Helm)
  md: {
    todR: { fps: 12, hit: 6, pool: -0.35, stone: [5, 0, 0] },
    todK: { fps: 12, hit: 11, pool: 0.3, stone: [5, 0, 0] },
    todD: { fps: 16.5, hit: 8, pool: 0, stone: [7, 0, 0] },
    todM: { fps: 12, hit: 15, pool: 0, stone: [5, 0, 0] },
    todX: { fps: 13, hit: 8, pool: 0, stone: [1, 0, 0] },
    hut: { fps: 13, hit: 8, pool: 0 },
  },
  // (todR: der Treffer wirft ihn zweimal um sich selbst; todK: er trocknet ein; todD: ein Purzelbaum, der letzte)
  te: {
    todR: { fps: 14, hit: 6, pool: -0.3 },
    todK: { fps: 10, hit: 7, pool: 0 },
    todD: { fps: 13, hit: 6, pool: 0.15 },
    todX: { fps: 13, hit: 7, pool: 0 },
  },
  // (todR: rücklings, die Garbe geht in die Decke; todK: er kniet, der Schädel fällt herunter und rollt davon; todD: herumgerissen; todS: er
  // zerfällt in seine Knochen, die Waffe daneben; todM: der Schädel zerspringt, der Rest feuert noch. Was dabei zu hören ist: draw/gerippe.ts)
  kn: {
    todR: { fps: 13, hit: 6, pool: -0.4 },
    todK: { fps: 11, hit: 4, pool: 0.1 },
    todD: { fps: 13, hit: 6, pool: 0 },
    todS: { fps: 16, hit: 8, pool: 0 },
    todM: { fps: 14, hit: 12, pool: 0 },
    todX: { fps: 14, hit: 8, pool: 0 },
    hut: { fps: 15, hit: 6, pool: 0 },
  },
};
/** Das wievielte Bild eines Tods nach t Sekunden zu sehen ist (was noch brennt, lodert eine Weile in Schleife) */
function stage(F: Fall, t: number, length: number): number {
  let n = Math.floor(t * F.fps);
  if (F.burn && n > F.burn[0]) {
    const [from, count, time] = F.burn;
    const over = n - from - Math.round(time * F.fps);
    n = over < 0 ? from + 1 + ((n - from - 1) % count) : from + count + 1 + over;
  }
  return Math.min(length - 1, n);
}
/** So lange steht jedes Bild einer Bewegung (Zeitpunkte, zu denen es endet; das letzte bleibt stehen) */
const STEPS: Record<string, Partial<Record<MoveName, number[]>>> = {
  sl: { hoch: [0.07, 0.15], quer: [0.07, 0.15], hieb: [0.05, 0.12, 0.22, 0.32], schwung: [0.05, 0.12, 0.22, 0.32] },
  sd: { hoch: [0.1], hieb: [0.08, 0.2, 0.36], zielen: [0.12, 0.3, 0.6], feuer: [0.05, 0.12, 0.3], laden: [0.1, 0.3, 0.55, 0.85, 1.12, 1.3, 1.46] },
  gd: { zielen: [0.12, 0.27, 0.4], laden: [0.22, 0.44, 0.66, 0.75, 0.84, 0.93, 1.05], rolle: [1, 2, 3, 4, 5, 6, 7].map((k) => (k * 0.52) / 8) },
  br: { hoch: [0.13, 0.32], hieb: [0.06, 0.13, 0.3, 0.45], zielen: [0.12, 0.24, 0.45], feuer: [0.05, 0.1, 0.22], laden: [0.1, 0.27, 0.4] },
  gh: { hoch: [0.07, 0.15], hieb: [0.05, 0.13, 0.22, 0.32], quer: [0.07, 0.15], schwung: [0.07, 0.17, 0.26, 0.34] },
  ko: { hoch: [0.14, 0.34], hieb: [0.05, 0.12, 0.36, 0.52], quer: [0.14, 0.34], schwung: [0.06, 0.13, 0.34, 0.5] },
  rm: { hoch: [0.1, 0.22], hieb: [0.06, 0.13, 0.3, 0.44], quer: [0.1, 0.22], schwung: [0.06, 0.13, 0.3, 0.44], zielen: [0.2, 0.42, 0.7], feuer: [0.05, 0.1, 0.16, 0.62], wuergen: [0.16, 0.55, 0.95] },
  sp: { zielen: [0.08, 0.16, 0.25, 0.34, 0.42], feuer: [0.08, 0.18] },
  // (immer hastiger, bis es ihn zerreißt)
  bl: { zielen: [0.14, 0.27, 0.38, 0.48, 0.56, 0.63] },
  ir: { zielen: [0.08, 0.16, 0.24] },
  // (hieb: drei Bilder im Satz – im Spiel nach dem Weg, nicht nach der Uhr –, dann landet er: LANDED)
  ha: { hoch: [0.09, 0.21, 0.31], hieb: [0.12, 0.3, 0.42, 0.52, 0.65, 0.77, 0.9] },
  wi: { hoch: [0.07], hieb: [0.06, 0.15, 0.26, 0.38] },
  // (er greift ins Feuer, reißt ab, stemmt hoch; danach lodert der Ball über ihm: look)
  ft: { zielen: [0.12, 0.23, 0.34], feuer: [0.06, 0.17, 0.27], quer: [0.11, 0.22, 0.34], schwung: [0.06, 0.16, 0.24] },
  // (die Stürze nach dem Uhrwerk gibt es nur im Zoo: sonst zählt, wie nah sie ist – look)
  bs: { zielen: [0.08, 0.18, 0.3], quer: [0.12, 0.22, 0.32], sturz: [0.07, 0.16, 0.25, 0.34, 0.46], krallen: [0.07, 0.16, 0.25, 0.34, 0.46] },
  // (maehen: drei Bilder Ausholen, dann fünf im Schlag: look)
  wg: { hoch: [0.08, 0.19], hieb: [0.06, 0.15, 0.26, 0.36], quer: [0.08, 0.19], schwung: [0.06, 0.15, 0.26, 0.36], maehen: [0.08, 0.19, 0.3, 0.36, 0.45, 0.56, 0.66] },
  // (maehen: erst der Haken, dann das Beil; wurf: er lässt los, sieht hinterher, nimmt das Beil zwischen die Zähne)
  si: { hoch: [0.12, 0.29], hieb: [0.05, 0.12, 0.34, 0.48], quer: [0.12, 0.29], schwung: [0.06, 0.13, 0.32, 0.46], maehen: [0.12, 0.29, 0.45, 0.52, 0.6, 0.67, 0.86], wurf: [0.09, 0.22] },
  // (hoch: zweimal hinein ins Seil, dann reißt es ihn mit hoch)
  gn: { hoch: [0.09, 0.2, 0.29, 0.38, 0.48, 0.57, 0.68], hieb: [0.05, 0.14, 0.26, 0.36, 0.44], quer: [0.14, 0.3, 0.46, 0.63], schwung: [0.06, 0.14, 0.24, 0.34, 0.43] },
  // (hat sie Luft geholt, zittert sie nur noch: look)
  kw: { hoch: [0.07, 0.15, 0.24, 0.33, 0.42, 0.52], hieb: [0.07, 0.16, 0.26, 0.35, 0.43], quer: [0.07, 0.15, 0.24, 0.33, 0.42, 0.52], schwung: [0.07, 0.16, 0.26, 0.35, 0.43] },
  // (die Augen glühen fast sofort auf, dann wächst er langsam weiter; steht er in voller Größe da, bebt er nur noch: look)
  ba: { hoch: [0.08, 0.16, 0.28, 0.44, 0.68, 0.98], hieb: [0.08, 0.17, 0.28, 0.39, 0.5], quer: [0.08, 0.16, 0.28, 0.44, 0.68, 0.98], schwung: [0.08, 0.17, 0.28, 0.39, 0.5] },
  // (der Mantel ist in einer Viertelsekunde offen: eher sähe man ihn nicht – danach zittert er nur noch vor Freude: look; maehen: der Schlag)
  al: { hoch: [0.05, 0.1, 0.16, 0.22, 0.28, 0.35], hieb: [0.06, 0.15, 0.32, 0.45, 0.57], quer: [0.05, 0.1, 0.16, 0.22, 0.28, 0.35], schwung: [0.06, 0.16, 0.34, 0.46, 0.58], maehen: [0.06, 0.14, 0.32, 0.45, 0.57] },
  // (die Maske ist in einer Viertelsekunde vom Gesicht: das ist die Warnung – danach flackert das Loch dahinter nur noch: look; maehen: der Schlag)
  sc: { hoch: [0.05, 0.11, 0.17, 0.23, 0.29, 0.36], hieb: [0.06, 0.14, 0.27, 0.35, 0.43], quer: [0.05, 0.11, 0.17, 0.23, 0.29, 0.36], schwung: [0.06, 0.14, 0.27, 0.35, 0.43], maehen: [0.06, 0.14, 0.27, 0.35, 0.43] },
  // (nach einer Viertelsekunde steht die Galle in ihr, dann wird sie nur noch praller, und zuletzt bebt sie: look; maehen: der Schlag)
  un: { hoch: [0.05, 0.11, 0.18, 0.27, 0.36, 0.46], hieb: [0.06, 0.13, 0.22, 0.3, 0.37], quer: [0.05, 0.11, 0.18, 0.27, 0.36, 0.46], schwung: [0.06, 0.13, 0.22, 0.3, 0.37], maehen: [0.06, 0.13, 0.22, 0.3, 0.37] },
};
/**
 * Fürst: so holt er aus – er reißt dem Gesicht das Maul auf, hebt die Fäuste, schlägt den Mantel um sich, ruft den Himmel an. Und so viel vom Ausholen ist
 * um, wenn das jeweils nächste Bild kommt; dann bebt er nur noch (nach gut einem Drittel ist zu sehen, was kommt)
 */
const SPELLS = { scream: 0, pound: 1, veil: 2, call: 3 },
  WIND: MoveName[] = ['hoch', 'quer', 'maehen', 'ruf'],
  WINDS = [0.06, 0.15, 0.26, 0.38, 0.52, 0.68],
  /** ... so spät kommt die Nachsalve (ai/lord.ts), so lange steht er danach noch da */
  AGAIN = 0.3,
  /** ... so lange tobt er, wenn ihm das Horn bricht, und so viel Zeit liegt zwischen zwei Treffern, die ihn herumreißen */
  RAGING = 1,
  UNSHAKEN = 0.8;
/** Häscher: in dieser Phase von „hieb“ setzt er auf – und so lange sieht er noch dorthin, wohin er gesprungen ist */
const LANDED = 0.42,
  SLIDE = 0.34;
/** Aus diesem Bild ist er bei dieser Bewegung nach t Sekunden */
function step(who: Figur, move: MoveName, t: number): number {
  const s = STEPS[who.id][move]!;
  let n = 0;
  while (n < s.length && t >= s[n]) n++;
  return n;
}
/** So lange reißt ihn ein Treffer herum: den Schützen am längsten, Brecher und Koloss kaum */
const HURT: Record<string, number> = { sz: 0.26, sl: 0.2, sd: 0.18, gd: 0.22, br: 0.15, gh: 0.22, ko: 0.14, rm: 0.19, sp: 0.2, bl: 0.24, ir: 0.2, ha: 0.2, wi: 0.2, ft: 0.2, bs: 0.2, wg: 0.2, si: 0.16, gn: 0.2, kw: 0.24, ba: 0.2, al: 0.22, sc: 0.26, un: 0.22, fu: 0.24, md: 0.2, te: 0.2, kn: 0.22 };
/** Zeit nach dem Schuss, in der es die Flinte noch hochreißt */
const KICK: Record<string, number> = { br: 0.3, sd: 0.44 };
/** Brecher: wann beim Durchladen die Hülse springt */
const EJECT = 0.42;
/** Söldner: wann er die Flinte aufklappt, die Hülsen springen, die neuen Patronen sitzen und sie wieder zuschnappt */
const CUES = [0.5, 0.62, 1.56, 1.8];
/** Gardist: wann die Magazine fallen, wann er die Waffen auf die neuen rammt */
const UZI_CUES = [0.05, 0.46];
/** ab dieser Größe auf dem Schirm (Anteil der vollen) zeigt er die gröbere Fassung */
const NEAR = 0.8;
const BRASS: RGB = [0.95, 0.72, 0.3],
  CASE: RGB = [0.8, 0.16, 0.1],
  SMOKE: RGB = [0.5, 0.5, 0.52],
  SHARD: RGB = [0.5, 0.56, 0.62],
  MAG: RGB = [0.2, 0.22, 0.26],
  DIRT: RGB = [0.42, 0.4, 0.38],
  GORE: RGB = [0.5, 0.03, 0.04],
  MARROW: RGB = [0.8, 0.72, 0.55],
  STONE: RGB = [0.52, 0.56, 0.54],
  GALL: RGB = [0.5, 0.95, 0.2],
  RUST: RGB = [0.62, 0.34, 0.18],
  EMBER: RGB = [1, 0.55, 0.14],
  LOAM: RGB = [0.34, 0.22, 0.13],
  COAL: RGB = [0.13, 0.12, 0.13],
  CINDER: RGB = [0.42, 0.39, 0.37],
  SPLINTER: RGB = [0.46, 0.32, 0.19],
  MOSS: RGB = [0.34, 0.45, 0.2],
  FLESH: RGB = [0.62, 0.08, 0.12],
  WISP: RGB = [0.3, 0.85, 1],
  CORPSE: RGB = [0.3, 1, 0.55],
  STEELY: RGB = [1, 0.86, 0.5],
  TEAR: RGB = [0.5, 0.72, 1],
  CRAPE: RGB = [0.14, 0.12, 0.2],
  PETAL: RGB = [0.5, 0.26, 0.29],
  RUBBLE: RGB = [0.58, 0.57, 0.54],
  STARLIT: RGB = [0.8, 0.88, 1],
  WOOLLY: RGB = [0.66, 0.74, 0.86],
  DUSK: RGB = [0.3, 0.17, 0.52],
  /** die drei Stoffe des Schemens */
  MOTLEY: RGB[] = [
    [0.17, 0.46, 0.44],
    [0.8, 0.76, 0.68],
    [0.6, 0.22, 0.3],
  ],
  SPECTRAL: RGB = [0.5, 0.58, 1],
  BROTHY: RGB = [0.1, 0.55, 0.44],
  GILT: RGB = [1, 0.78, 0.28],
  PALLID: RGB = [0.66, 0.7, 0.58];
/** Blut auf dem Boden: dunkel, nicht leuchtend wie das der Brut */
export const STAIN: RGB = [0.2, 0.012, 0.014];
/** ... und vom Feuerteufel bleibt nur Ruß */
export const SOOT: RGB = [0.055, 0.045, 0.04];
/** ... und vom Wiedergänger, der schon lange kein Blut mehr hat, Knochenmehl und Rost */
export const GRIT: RGB = [0.17, 0.12, 0.08];
/** ... und vom Klageweib, in dem nichts mehr war als Tränen, ein dunkler, nasser Fleck */
export const WEPT: RGB = [0.03, 0.055, 0.12];
/** ... und vom Alb, in dem nichts war als schlechte Träume, ein violetter Schatten */
export const DREAMT: RGB = [0.075, 0.03, 0.13];
/** ... und von der Unke Brunnenwasser: dunkel, damit es keiner mit der Galle verwechselt, in der man nicht stehen darf */
export const DREGS: RGB = [0.012, 0.075, 0.06];
/** Mehr Licht nimmt er nicht an: neben Mündungsfeuer und Explosionen bliebe sonst nur ein weißer Umriss. */
const BRIGHT = 1.12;
export function calm(l: [number, number, number]): void {
  const m = Math.max(l[0], l[1], l[2]);
  if (m > BRIGHT) for (let i = 0; i < 3; i++) l[i] *= BRIGHT / m;
}
/** Flügelschläge des Speiers je Sekunde – und wenn er nur noch einen Flügel hat */
const BEAT = 2.5,
  BEAT_LAME = 4.1;
/** Schwanzschläge des Irrlichts je Sekunde; ab dieser Drehung (Bogenmaß je Sekunde) legt es sich in die Kurve; ab diesen Entfernungen reißt es den Rachen auf */
const FLIT = 2.8,
  LEAN = 1.3,
  GAPE = [2.7, 1.9, 1.3];
/** Klappern einem ganzen Schwarm die Zähne, liegt zwischen zweien mindestens so viel Zeit (Sekunden) */
const CHATTER_GAP = 0.13;
let chattered = 0;
/** ... und ebenso, wenn eine ganze Meute an ihren Ketten zerrt */
const CLINK_GAP = 0.12;
let clinked = 0;
/** ... und Wichte beißen oft im selben Augenblick */
const NIP_GAP = 0.07;
let nipped = 0;
/** Feuerteufel: bis auf diese Entfernung lässt er den Spieler nicht aus den Augen, wenn er nicht geradewegs auf ihn zuläuft; kommt der näher als FRIGHT, gibt er Fersengeld */
const GAZE = 9.4,
  FRIGHT = 2.9;
/** So lange dauert sein Drehsprung, und so weit dreht er sich dabei mindestens (Bogenmaß) */
const WHIRL = 0.62,
  WHIRL_MIN = 5.2,
  TURN = Math.PI * 2;
/** Flügelschläge der Blutschwinge je Sekunde: im Kreisen, wenn sie satt davonzieht (oder sich abmüht, auf der Stelle zu bleiben), wenn sie taumelt */
const FLAP = 3,
  FLAP_HARD = 4.4,
  FLAP_LOST = 3.7;
/** ... so lange dauert ihr Überschlag, so nah reißt sie im Sturz das Maul ganz auf, und so schnell dreht sie sich, wenn sie benommen ist */
const ROLL = 0.5,
  SNAP = 1.7,
  DIZZY = 2.4;
/** Der Wiedergänger: so viele Sekunden zerfällt er, so viele Bilder je Sekunde ... */
const CRUMBLE = 0.6;
/** ... ab dieser Entfernung (und so viel später wieder nicht mehr) geht er hinter den Schild, unter diesem Tempo schlurft er nur */
const SHIELDED = [4, 4.8],
  TRUDGE = 1.15,
  /** ... so weit wendet er sich zur Seite, wenn er mit einer Schulter voran kommt (Bogenmaß), und so viel Platz braucht er, um sich um sich selbst zu drehen */
  FLANK = 1.08,
  ROOM = 3;
/** Seine drei Schläge: von oben, mit links, mit der flachen Klinge herum */
const blow = (f: Figure): number => f.blows % 3;
/** ... und schleifen vier von ihnen ihre Schwerter, kreischt es nicht viermal */
const DRAG_GAP = 0.16;
let dragged = 0;
/** Schinder: so lange dreht er sich mit dem Haken, bevor er loslässt, so oft in der Sekunde kreist der vorher über seinem Kopf ... */
const HAMMER = 0.34,
  ORBITS = 3.3,
  /** ... so oft in der Sekunde greift er um: wenn einer daran hängt, und wenn nicht */
  HANDS = 1.5,
  HANDS_FREE = 2.6;
/** ... und was seine Kette gerade macht: nichts, der Haken fliegt, er sitzt im Spieler, er kommt leer zurück */
const HAUL = { none: 0, out: 1, caught: 2, back: 3 };
/** ... ab dieser Entfernung wetzt er im Gehen das Beil, bis zu dieser kommt er mit einer Flanke voran */
const WHETTING = 5,
  FLANKING = 11,
  /** ... so weit wendet er sich dabei zur Seite (Bogenmaß) */
  ABEAM = 1.36;
/** Glöckner: so lange zerrt er an der Glocke, die ihm über den Kopf gefallen ist; ab diesen Winkeln (Bogenmaß) zwischen seinem Weg und dem Spieler läuft er seitwärts, nimmt er Reißaus – und so weit steht er beim Läuten schräg */
const STUCK = 1.05,
  SIDELONG = 0.75,
  AWAY = 2.15,
  ASKEW = 0.62;
/** Klageweib: so lange verbirgt sie ihr Gesicht, wenn ihr der Schleier weggerissen wird; unter diesem Tempo schwebt sie auf der Stelle; so oft in der Sekunde wogt das Haar, wenn sie steht – und mit jeder Einheit je Sekunde öfter; und so oft schluchzt sie bei einem Atemzug */
const BARED = 1.15,
  ADRIFT = 0.25,
  SWAY = 0.62,
  SWAY_PACE = 0.3,
  SOBS = 0.42;
/** Basilisk: so lange windet er sich, wenn ihm das Eisen abplatzt; so schnell wendet er sich im Gleiten; so oft hört man ihn bei einem Bogen schleifen */
const FREED = 0.95,
  WEND = 5,
  SCRAPE = 0.6;
/** Alb: so lange fasst er sich an den Kopf, wenn ihm die Mütze davonfliegt; ab diesem Winkel (Bogenmaß) zwischen seinem Weg und dem Spieler wendet er ihm den Rücken; so weit hört man seinen Wecker; und erst so viel Schleier liegt auf ihm, wenn er sich in den Mantel schlägt */
const HATLESS = 0.8,
  BACKS = 1.75,
  /** ... so weit wendet er sich zur Seite, wenn er mit einer Schulter voran auf ihn zuschleicht, und wenn er zugeschlagen hat */
  SIDLE = 1.12,
  TURNED = 1.5,
  TICKING = 6,
  VEILING = 0.05;
/** ... und ticken drei Wecker, dann nicht im selben Augenblick */
const TICK_GAP = 0.09;
let ticked = 0;
/**
 * Schemen: Sie tanzen alle nach derselben Musik. So viele Takte in der Sekunde; auf jede Eins drehen sie sich um so viel weiter (Bogenmaß), und zwar so
 * schnell; so weit hört man ihre Spieluhr; ab hier lässt er die Dame stehen und greift nach dem Spieler (näher, weiter) – und so lange hält er sich
 * die gesprungene Maske (CRACKED)
 */
const BARS = 1.05,
  PIVOT = (Math.PI * 3) / 4,
  WHEEL = 5.6,
  HEARD = 9,
  REACHING = [1.5, 1.9],
  /** ... so lange nach dem Schlag dreht er sich schon wieder weg (Sekunden) – und erst wenn er so lange auf der Stelle hängt, hört er auf zu tanzen */
  STRUCK = 0.3,
  STALLED = 0.6,
  CRACKED = 0.75;
/**
 * Unke: auf drei Arten speit sie – mit geblähter Kehle, mit beiden Händen in den Mundwinkeln, oder sie dreht einem den Rücken zu, und die Brut tut
 * es für sie. So lange schüttelt sie sich, wenn ihr die Krone abreißt; ab diesem Tempo hüpft sie (und so lange noch); so oft ruft sie; und so weit
 * dreht sie sich dabei zur Seite, wenn sie sich das Maul aufreißt (Bogenmaß)
 */
const SPITS = { sac: 0, hands: 1, brood: 2 },
  SHED = 0.8,
  HOPS = [1.05, 0.9],
  CALLS = 0.16,
  AGAPE = 0.5;
/** ... und jeder Schlag erklingt nur einmal, auch wenn drei von ihnen tanzen */
let chimed = -1;
/** ... und scharren zwei Haken, dann nicht im selben Augenblick */
const TRAWL_GAP = 0.2;
let trawled = 0;
/** So viele von ihnen sind die Einäugigen */
const ONE_EYED = 0.42;
const TILT_IN = 1 / Math.sin((13 * Math.PI) / 180);

/** Fester Zufall 0..1 aus Keim und Zähler */
export const dice = (seed: number, n: number): number => {
  const v = Math.sin(seed * 91.7 + n * 47.3) * 43758.5453;
  return v - Math.floor(v);
};

export function figureOf(e: Enemy): Figure {
  return (e.fig ??= {
    yaw: e.seed,
    ph: e.seed,
    gait: '',
    px: e.x,
    pz: e.z,
    pace: 0,
    hurtT: 0,
    hurtK: 0,
    flash: 1,
    shots: 0,
    blows: Math.floor(dice(e.seed, 3) * 2),
    was: e.state,
    pumped: true,
    cue: 9,
    bare: e.type === 'imp' && dice(e.seed, 7) < ONE_EYED,
    puff: dice(e.seed, 11),
    hx: e.x,
    hz: e.z,
    tx: e.x,
    tz: e.z,
    wait: 1 + 3 * dice(e.seed, 0),
    turns: e.type === 'wraith' || e.type === 'marauder' || e.type === 'familiar' ? Math.floor(dice(e.seed, 2) * CAST[e.type]!.faces) : 0,
    whirl: -1,
    from: 0,
    sweep: 0,
    flees: false,
    glee: false,
    wheel: 0,
    whim: 0,
    chain: 0,
    rump: -1,
    sits: 1,
    demo: '',
  });
}

/** Einmal je Bild und Mann: Blick, Gang und Schritt folgen dem, was er tut. */
export function animate(g: Game, e: Enemy, dt: number): void {
  const f = figureOf(e);
  if (dt <= 0) return;
  const who = CAST[e.type]!;
  const gunner = e.type === 'gunner',
    dandy = e.type === 'trooper',
    maw = e.type === 'maw',
    ghoul = e.type === 'grunt',
    brute = e.type === 'brute',
    stony = e.type === 'spitter',
    bloat = e.type === 'bloater',
    wisp = e.type === 'skull',
    hound = e.type === 'leaper',
    wight = e.type === 'imp',
    fiend = e.type === 'pyro',
    bat = e.type === 'bat',
    knight = e.type === 'revenant',
    butcher = e.type === 'flayer',
    monk = e.type === 'ringer',
    widow = e.type === 'banshee',
    snake = e.type === 'basilisk',
    mare = e.type === 'alb',
    mummer = e.type === 'wraith',
    toad = e.type === 'toad',
    prince = e.type === 'lord';
  if (prince && f.cue === 9) emerge(g, e);
  f.hurtT = Math.max(0, f.hurtT - dt);
  // (der Blähling blinkt, wenn er sich aufbläht: das ist kein Treffer)
  // (und den Fürsten wirft nicht jede Kugel aus dem Tritt)
  if (e.flash > f.flash + 0.05 && !(bloat && e.state === S_WINDUP) && !(prince && g.time < f.wait)) {
    // getroffen – jedes Mal reißt es ihn anders herum
    f.hurtT = HURT[who.id];
    f.hurtK = (f.hurtK + 1 + Math.floor(dice(e.seed, e.hp) * 2)) % 3;
    if (monk && f.bare) g.sfx.play(plink(g.volAt(e.x, e.z)));
    if (mummer) g.sfx.play(jingle(g.volAt(e.x, e.z) * 0.8, 3));
    if (prince) f.wait = g.time + UNSHAKEN;
  }
  f.flash = e.flash;

  const mx = e.x - f.px,
    mz = e.z - f.pz;
  f.px = e.x;
  f.pz = e.z;
  const d = Math.min(Math.hypot(mx, mz), 0.3);
  f.pace += (d / dt - f.pace) * Math.min(1, dt * 14);

  if (e.type === 'marauder') return drill(g, e, f, dt, mx, mz, d);
  if (e.type === 'familiar') return caper(g, e, f, dt, mx, mz, d);
  if (e.type === 'rattler') return march(g, e, f, dt, mx, mz, d);

  // ---- er holt aus, schlägt zu, lädt durch
  if (e.state !== f.was) {
    if (!gunner && e.state === S_WINDUP) {
      if (!butcher || e.act === 0) f.blows++;
      if (butcher) {
        // (wirft er, hört man die Kette: ai/flayer.ts)
        if (e.act === 0) g.sfx.play(growl(g.volAt(e.x, e.z), f.bare));
      } else if (ghoul) g.sfx.play(hiss(g.volAt(e.x, e.z)));
      else if (brute) g.sfx.play(groan(g.volAt(e.x, e.z), f.bare));
      else if (stony) g.sfx.play(gurgle(g.volAt(e.x, e.z)));
      else if (bloat) g.sfx.play(swell(g.volAt(e.x, e.z)));
      else if (wight) g.sfx.play(creak(g.volAt(e.x, e.z) * 0.7));
      else if (knight) g.sfx.play(grate(g.volAt(e.x, e.z)));
      else if (monk) g.sfx.play((f.bare ? wheeze : tug)(g.volAt(e.x, e.z)));
      // (dass sie Luft holt, hört man schon: ai/banshee.ts – ohne Binde knackt dazu der Kiefer)
      else if (widow && f.bare) g.sfx.play(unhinge(g.volAt(e.x, e.z)));
      // (er rasselt – und die Klappen gehen auf, wenn er noch welche hat)
      else if (snake) {
        g.sfx.play(bones(g.volAt(e.x, e.z)));
        if (!f.bare) g.sfx.play(shutters(g.volAt(e.x, e.z)));
      }
      // (er faucht: ai/alb.ts – und der Mantel fliegt auf, oder er wetzt hinter dem Rücken die Krallen)
      else if (mare) g.sfx.play((blow(f) === 2 ? knives : unfold)(g.volAt(e.x, e.z)));
      // (er lüftet die Maske)
      else if (mummer) g.sfx.play(unmask(g.volAt(e.x, e.z)));
      // (sie quakt: ai/toad.ts. Hat sie ihm eben den Rücken gezeigt, dreht sie sich meist gar nicht erst um)
      else if (toad) {
        const away = Math.abs(angDiff(Math.atan2(g.z - e.z, g.x - e.x), f.yaw)) > 1.9;
        f.chain = away && dice(e.seed, f.blows + 20) < 0.75 ? SPITS.brood : f.blows % 3;
        if (f.chain === SPITS.hands) g.sfx.play(pry(g.volAt(e.x, e.z)));
        g.sfx.play(chorus(g.volAt(e.x, e.z) * (f.chain === SPITS.brood ? 1 : 0.5), f.chain === SPITS.brood ? 7 : 3, true));
      } else if (prince) conjure(g, e);
    }
    if (prince) {
      if (f.was === S_WINDUP && e.state === S_RECOVER) unleash(g, e, false);
      if (e.state === S_SPAWN) {
        // das Gesicht spuckt ihn wieder aus, und er sieht einen schon an
        f.yaw = Math.atan2(g.z - e.z, g.x - e.x);
        f.gait = '';
        g.sfx.play(gulped(g.volAt(e.x, e.z), true));
      }
    }
    if (f.was === S_WINDUP && e.state === S_RECOVER && !gunner && !dandy && !stony && !toad && !prince) {
      if (e.type === 'merc' && e.act === 1) f.cue = 0;
      else if (e.type === 'heavy' && e.act === 1) f.pumped = false;
      // (der Ghul beißt jedes zweite Mal: da klappen die Kiefer zu)
      else if (ghoul && f.blows & 1) g.sfx.play(snap(g.volAt(e.x, e.z)));
      else if (wight) {
        if (Math.abs(g.time - nipped) > NIP_GAP) g.sfx.play(nip(g.volAt(e.x, e.z)));
        nipped = g.time;
      }
      // (der Feuerball faucht schon: ai/pyro.ts – aber jeder zweite Wurf bringt ihn zum Kichern)
      else if (fiend) {
        if (f.blows & 1) g.sfx.play(cackle(g.volAt(e.x, e.z)));
        f.glee = !(f.blows & 1);
      }
      // (jeder dritte Schlag des Wiedergängers kommt von links: mit dem Schild – oder mit dem eigenen Kopf)
      else if (knight && blow(f) === 1) g.sfx.play((f.bare ? toll : bash)(g.volAt(e.x, e.z)));
      // (der dritte Schlag des Schinders: erst saust der Haken herab)
      else if (butcher && e.act === 0 && blow(f) === 2) g.sfx.play(lash(g.volAt(e.x, e.z)));
      // (die Glocke des Glöckners läutet schon: ai/ringer.ts – ist er blind, hört man auch den Klöppel auf der Bronze, sonst die Krähe)
      else if (monk) g.sfx.play((f.bare ? strike : caw)(g.volAt(e.x, e.z) * (f.bare ? 1 : 0.6)));
      // (bricht sein Blick, schlagen dem Basilisken die Klappen zu; brennt er, hört man das schon: ai/basilisk.ts)
      else if (snake) {
        if (e.act === 0 && !f.bare) g.sfx.play(clapShut(g.volAt(e.x, e.z)));
      }
      // (die Umarmung des Albs: der Mantel schlägt zusammen)
      else if (mare && blow(f) === 1) g.sfx.play(clasp(g.volAt(e.x, e.z)));
      else if (mummer) g.sfx.play(stroke(g.volAt(e.x, e.z), blow(f) === 1));
      // (das Rippenmaul macht seinen Lärm selbst, wenn es speit: ai/maw.ts – und das Klageweib schreit: ai/banshee.ts)
      else if (!widow && (!(maw || butcher) || e.act === 0)) g.sfx.swing(g.volAt(e.x, e.z), e.type === 'heavy' || brute || butcher);
      if (brute) g.sfx.play(slam(g.volAt(e.x, e.z)));
    }
    if (hound && f.was === S_LEAP && e.state === S_RECOVER) g.sfx.play(clap(g.volAt(e.x, e.z)));
    if (mummer && e.state === S_FADE) g.sfx.play(unstitch(g.volAt(e.x, e.z)));
    if (mummer && f.was === S_FADE) {
      // sooft er sich auflöst, kommt er mit einem anderen Gesicht wieder – und sieht einen gleich damit an
      f.turns = (f.turns + 1 + Math.floor(dice(e.seed, g.time) * (SCHEMEN.faces - 1))) % SCHEMEN.faces;
      f.yaw = Math.atan2(g.z - e.z, g.x - e.x);
      f.gait = 'gehen';
      f.rump = -1;
    }
    f.was = e.state;
  }
  if (!f.pumped && (e.t >= EJECT || e.state !== S_RECOVER)) {
    f.pumped = true;
    if (e.state === S_RECOVER) pump(g, e);
  }

  if (e.type === 'merc') {
    if (e.state !== S_RECOVER) f.cue = 9;
    else if (f.cue < CUES.length && e.t >= CUES[f.cue]) reload(g, e, f.cue++);
    // die Weste bricht, der Hut fliegt
    if (!f.bare && e.hp <= e.maxHp / 2) g.gang.bodies.push(doff(g, e));
    smoke(g, e, dt);
  }

  // die Hälfte seines Lebens ist hin: dem Ghul fehlt der linke Arm, dem Rippenmaul ein Horn, dem Koloss ein Reifen, dem Speier der linke Flügel, dem Blähling der Spund, dem Häscher der Maulkorb, dem Feuerteufel das Ende seines Pfahls, dem Schinder der Balg, dem Glöckner das Dach über dem Kopf, dem Klageweib der Schleier, dem Basilisken das Eisen vor den Augen, dem Alb die Schlafmütze, dem Schemen die halbe Maske, der Unke die Krone, ein Auge und die halbe Brut
  if (!f.bare && (ghoul || brute || maw || stony || bloat || hound || fiend || butcher || monk || widow || snake || mare || mummer || toad) && e.hp <= e.maxHp / 2) {
    f.bare = true;
    // (unter „Morsch“ kommen sie schon so aus dem Licht: da fliegt nichts mehr)
    if (ghoul && e.flash > 0) g.gang.bodies.push(maim(g, e));
    if (brute && e.flash > 0) g.gang.bodies.push(spring(g, e));
    if (stony && e.flash > 0) g.gang.bodies.push(lop(g, e));
    if (bloat && e.flash > 0) g.gang.bodies.push(pop(g, e));
    if (hound && e.flash > 0) g.gang.bodies.push(unbox(g, e));
    if (fiend && e.flash > 0) g.gang.bodies.push(shear(g, e));
    if (butcher && e.flash > 0) g.gang.bodies.push(skin(g, e));
    if (monk && e.flash > 0) g.gang.bodies.push(cave(g, e));
    if (widow && e.flash > 0) g.gang.bodies.push(bareFace(g, e));
    if (snake && e.flash > 0) g.gang.bodies.push(unblind(g, e));
    if (mare && e.flash > 0) g.gang.bodies.push(rouse(g, e));
    if (mummer && e.flash > 0) g.gang.bodies.push(deface(g, e));
    if (toad && e.flash > 0) g.gang.bodies.push(depose(g, e));
  }
  if (prince) {
    if (!f.bare && e.hp < e.maxHp * BOSS_RAGE) {
      f.bare = true;
      g.gang.bodies.push(dethrone(g, e));
      f.wheel = 1;
    }
    // (ihm bricht das Horn, wann es will; toben kann er erst, wenn er nicht gerade zaubert)
    if (f.wheel > 0 && e.state === S_CHASE) {
      f.wheel = 0;
      f.rump = 0;
      g.sfx.play(bellow(g.volAt(e.x, e.z), RAGING));
    }
    if (f.rump >= 0) {
      f.rump += dt;
      if (f.rump > RAGING || e.state !== S_CHASE) f.rump = -1;
    }
    if (e.state === S_RECOVER) {
      if (f.glee && f.shots === 0 && f.chain !== SPELLS.call && e.t >= AGAIN) unleash(g, e, true);
      if (f.chain === SPELLS.call) f.glee = g.lab.cutter !== null;
    }
  }
  if (bat) feast(g, e, dt);
  if (butcher) hoist(g, e, dt);
  if ((monk || widow || snake || mare || mummer || toad) && f.rump >= 0) {
    f.rump += dt;
    if (f.rump > (widow ? BARED : snake ? FREED : mare ? HATLESS : mummer ? CRACKED : toad ? SHED : STUCK) || e.state !== S_CHASE) f.rump = -1;
  }
  if (knight) {
    if (!f.bare && e.lives === 0 && e.state !== S_DOWN) {
      // er steht wieder auf – aber nicht alles kommt mit
      f.bare = true;
      f.gait = '';
      if (e.state === S_SPAWN) g.gang.bodies.push(strew(g, e));
    }
    smoulder(g, e, dt);
  }
  if (bloat && f.bare) leak(g, e, dt);
  if (wisp) lure(g, e, dt);

  if (dandy) {
    if (e.state !== S_RECOVER || e.act !== 3) f.cue = 0;
    else if (f.cue < UZI_CUES.length && e.t >= UZI_CUES[f.cue]) swap(g, e, f.cue++);
  }

  // ---- wohin er schaut
  const foe = Math.atan2(g.z - e.z, g.x - e.x);
  // (weicht der Fürst zurück, dann mal rückwärts und ohne den Blick zu wenden, mal lässt er einen stehen und geht)
  const yields = prince && e.state === S_CHASE && d > 1e-4 && mx * Math.cos(foe) + mz * Math.sin(foe) < -0.4 * d && dice(e.seed, Math.floor(g.time * 0.4 + e.seed)) < 0.25;
  let want = foe,
    speed = 11;
  if (e.post) {
    want = f.wait > 0 ? e.seed + f.turns * 1.9 : Math.atan2(f.tz - e.z, f.tx - e.x);
    speed = 3.6;
  } else if ((gunner && e.state === S_RECOVER) || ((dandy || maw) && e.volley > 0) || (maw && e.state === S_WINDUP && e.act !== 0)) want = e.aim;
  else if (dandy && e.state === S_WINDUP && e.act === 2) {
    // die Rolle: kopfüber dorthin, wohin er will
    want = Math.atan2(e.leapZ, e.leapX);
    speed = 40;
  }
  // (der Fürst kommt mit gesenkten Hörnern, oder er geht mit dem Leib voran um einen herum, und Brust und Kopf bleiben beim Spieler)
  else if (prince) {
    speed = e.state === S_SPAWN ? 40 : f.rump >= 0 ? 3 : e.state === S_CHASE ? 4.5 : 12;
    if (e.state === S_CHASE && f.rump < 0 && !yields && f.pace > 0.3 && d > 1e-4) want = Math.atan2(mz, mx);
    // (wen das Gesicht verschluckt, der dreht sich nicht mehr um)
    if (e.state === S_WINDUP && e.act === ACT_BLINK) want = f.yaw;
  }
  // (im Satz sieht der Häscher dorthin, wohin er springt – und auch noch, solange er ausrutscht)
  else if (hound && (e.state === S_LEAP || (e.state === S_RECOVER && e.t < SLIDE))) {
    want = Math.atan2(e.leapZ, e.leapX);
    speed = 40;
  }
  // (die Flinte zeigt dorthin, wohin er zielt; wer zuschlägt, sieht den Spieler an)
  else if ((gunner && e.state === S_WINDUP) || (shotgun(e) && (e.type === 'heavy' || e.state === S_WINDUP || e.t < KICK.sd))) want = Math.atan2(e.leapZ, e.leapX);
  // (der Feuerteufel geht mit dem Leib dorthin, wohin er will, nur der Kopf bleibt beim Spieler; rückwärts hüpft er bloß, solange der nicht zu nah kommt)
  else if (fiend && e.state === S_CHASE && f.pace > 0.5 && d > 1e-4) {
    const way = Math.atan2(mz, mx),
      gap = Math.hypot(g.x - e.x, g.z - e.z),
      off = angDiff(foe, way);
    const away = gap < GAZE && Math.abs(off) > 2.1;
    f.flees = away && (f.flees || gap < FRIGHT);
    want = away && !f.flees ? foe : way;
    if (e.daze <= 0 && f.hurtT <= 0 && gap < GAZE && Math.abs(off) > 0.75 && !away) {
      // er wechselt die Seite – oder er hat eben geworfen und freut sich: Drehsprung (wenn ihm bis zum nächsten Wurf die Zeit bleibt)
      const side = off < 0 ? 0 : 1;
      if ((f.glee || (f.gait === 'seit' && side !== f.turns)) && f.whirl < 0 && e.cool > WHIRL + 0.1) {
        f.whirl = 0;
        f.from = f.yaw;
        f.sweep = (((way - f.yaw) % TURN) + TURN) % TURN;
        while (f.sweep < WHIRL_MIN) f.sweep += TURN;
        g.sfx.play(whoosh(g.volAt(e.x, e.z)));
      }
      f.glee = false;
      f.turns = side;
    }
  }
  else if (bat) {
    // die Blutschwinge fliegt dorthin, wohin sie sieht; nur zum Schreien wendet sie sich ihm zu, und benommen dreht sie sich im Kreis
    if (e.state === S_LEAP) {
      want = Math.atan2(e.leapZ, e.leapX);
      speed = 40;
    } else if (lost(e)) want = f.yaw + (dice(e.seed, 2) < 0.5 ? DIZZY : -DIZZY) * dt;
    else if (e.state !== S_WINDUP && f.pace > 0.5 && d > 1e-4) {
      want = Math.atan2(mz, mx);
      speed = 8;
      // kehrt sie um, überschlägt sie sich – und manchmal auch einfach so
      const whim = Math.floor(g.time * 0.42 + e.seed);
      const turned = f.wheel !== 0 && e.wheel !== f.wheel;
      if ((turned || (whim !== f.whim && f.wheel !== 0 && dice(e.seed, whim) < 0.34)) && f.whirl < 0 && e.state === S_CHASE && e.cool > ROLL + 0.1) {
        f.whirl = 0;
        g.sfx.play(ruffle(g.volAt(e.x, e.z) * 0.6));
      }
      f.whim = whim;
      f.wheel = e.wheel;
    }
  }
  else if ((knight || butcher) && f.gait === 'seit' && e.state === S_CHASE) {
    want = foe + (f.turns ? -1 : 1) * (butcher ? ABEAM : FLANK);
    speed = 6;
  }
  // (der Glöckner geht mit dem Leib dorthin, wohin er will, und sieht nur mit dem Kopf zum Spieler; läutet er, steht er etwas schräg, mal so, mal so)
  else if (monk && f.rump >= 0) speed = 0.7;
  else if (monk && e.state === S_CHASE) {
    speed = 7;
    if (f.pace > 0.35 && d > 1e-4) want = Math.atan2(mz, mx);
  } else if (monk && (e.state === S_WINDUP || e.state === S_RECOVER)) want = foe + (f.blows & 1 ? ASKEW : -ASKEW * 0.5);
  // (das Klageweib sieht ihn an, wenn es Luft holt: in ihrem Mund wird es hell, das muss er sehen – erst der Schrei reißt sie herum. Sonst treibt sie dahin, wohin sie will, und sieht nur mit dem Kopf zum Spieler; will sie auf einmal andersherum, dreht sie sich im Totentanz)
  else if (widow && e.state === S_RECOVER) want = foe + (dice(e.seed, f.blows) < 0.5 ? ASKEW : -ASKEW);
  else if ((widow || snake) && f.rump >= 0) speed = 1.2;
  // (der Basilisk ebenso: der Leib gleitet, wohin er will, nur Hals und Kopf wenden sich um; kehrt er um, wirft er sich herum)
  else if ((widow || snake) && e.state === S_CHASE) {
    speed = snake ? WEND : 6;
    if (f.pace > 0.35 && d > 1e-4) {
      const way = Math.atan2(mz, mx),
        off = angDiff(foe, way),
        side = off < 0 ? 0 : 1;
      want = way;
      if (f.gait === 'seit' && side !== f.turns && Math.abs(off) > SIDELONG && Math.abs(off) < AWAY && f.whirl < 0 && f.hurtT <= 0 && e.daze <= 0 && e.cool > WHIRL + 0.1) {
        f.whirl = 0;
        f.from = f.yaw;
        f.sweep = (((way - f.yaw) % TURN) + TURN) % TURN;
        while (f.sweep < WHIRL_MIN) f.sweep += TURN;
        f.turns = side;
        g.sfx.play((snake ? slither : swirl)(g.volAt(e.x, e.z)));
      }
    }
  }
  // (der Basilisk starrt ihn an: jedes zweite Mal liegt der Leib dabei schräg, und nur der Kopf zeigt zum Spieler; hat er gebrannt, wendet er sich halb ab)
  else if (snake && e.state === S_WINDUP) want = foe + (f.blows & 1 ? (SLANT * Math.PI) / 180 : 0);
  else if (snake && e.state === S_RECOVER) {
    speed = 5;
    want = foe + (e.act === 1 && f.blows & 1 ? (SLANT * Math.PI) / 180 : e.act === 0 || e.t < 0.2 ? 0 : dice(e.seed, f.blows) < 0.5 ? ASKEW : -ASKEW);
  }
  // (der Alb schleicht mit dem Leib dorthin, wohin er will, und lässt den Spieler nicht aus den Augen. Hat man ihn gesehen und wieder verloren, schlägt er sich in seinen Mantel: einmal herum, und er ist weg)
  else if (mare && e.state === S_CHASE) {
    speed = 9;
    if (f.pace > 0.35 && d > 1e-4) {
      want = Math.atan2(mz, mx);
      // (geradewegs auf den Spieler zu geht er nie: mal schiebt er die eine Schulter vor, mal die andere – der Mantel ist immer dazwischen)
      if (e.veil > 0.5 && Math.abs(angDiff(foe, want)) < SIDELONG) {
        const c = dice(e.seed, Math.floor(g.time * 0.7 + e.seed * 3));
        want = foe + (c < 0.4 ? SIDLE : c < 0.8 ? -SIDLE : 0);
        speed = 5;
      }
    }
    if (e.veil < 0.02) f.glee = true;
    else if (f.glee && e.veil > VEILING) {
      f.glee = false;
      if (f.whirl < 0 && f.hurtT <= 0 && f.rump < 0) {
        f.whirl = 0;
        f.from = f.yaw;
        f.sweep = (((want - f.yaw) % TURN) + TURN) % TURN;
        while (f.sweep < WHIRL_MIN) f.sweep += TURN;
        g.sfx.play(enfold(g.volAt(e.x, e.z)));
      }
    }
  }
  // (hat er zugeschlagen, dreht er sich weg: er will schon wieder verschwinden)
  else if (mare && e.state === S_RECOVER && e.t > 0.16) {
    speed = 4.2;
    want = foe + (dice(e.seed, f.blows) < 0.5 ? TURNED : -TURNED);
  }
  // (der Schemen tanzt: auf jede Eins drei Achtel weiter herum, und nur die Maske bleibt beim Spieler. Hat er ihn gleich, ist der Walzer aus; und ein Treffer reißt ihn herum. Löst er sich auf, bleibt er, wie er ist)
  else if (mummer && e.state === S_FADE) want = f.yaw;
  else if (mummer) {
    const waltzes = (e.state === S_CHASE || (e.state === S_RECOVER && e.t > STRUCK)) && f.gait === 'gehen' && f.hurtT <= 0 && e.daze <= 0 && f.rump < 0;
    speed = waltzes ? WHEEL : 14;
    // (greift er zu, steht er schräg: einmal die linke Schulter voran, einmal die rechte – nur verbeugen tut er sich vor einem)
    if (e.state === S_WINDUP || e.state === S_RECOVER) want = foe + ([1, -1, 0][blow(f)] * ASLANT * Math.PI) / 180;
    if (waltzes) want = foe + (Math.floor(g.time * BARS) + Math.floor(dice(e.seed, 6) * 8)) * PIVOT * (dice(e.seed, 9) < 0.5 ? 1 : -1);
  }
  // (die Unke kriecht mit dem Leib dorthin, wohin sie will, und schielt nur zum Spieler; kommt er ihr zu nah, hüpft sie davon und sieht sich nicht um – das tun die auf ihrem Rücken. Speien sie für sie, kehrt sie ihm den Hintern zu)
  else if (toad && f.rump >= 0) speed = 3;
  // (benommen dreht sie sich zu ihm hin: den Bauch soll er sehen)
  else if (toad && e.daze > 0) speed = 4;
  else if (toad && (e.state === S_WINDUP || e.state === S_RECOVER)) {
    speed = 12;
    want = foe + (f.chain === SPITS.brood ? Math.PI : f.chain === SPITS.hands ? (dice(e.seed, f.blows) < 0.5 ? AGAPE : -AGAPE) : 0);
  } else if (toad && e.state === S_CHASE) {
    speed = 6;
    if (f.pace > 0.3 && d > 1e-4) want = Math.atan2(mz, mx);
  }
  // (der Schinder sitzt: so schnell dreht er sich nicht um)
  else if (butcher && f.rump >= 0) speed = 1.2;
  // (der Speier hängt in der Luft und lässt den Spieler nicht aus den Augen)
  else if (!stony && e.state === S_CHASE && (gunner || dandy || e.type === 'merc' ? e.act === 0 : e.act === 0 && Math.hypot(g.x - e.x, g.z - e.z) > 1.7) && f.pace > 0.5 && d > 1e-4) want = Math.atan2(mz, mx);
  // (ein Haufen Gebein dreht sich nicht um)
  if (knight && e.state === S_DOWN) want = f.yaw;
  let turned = clamp(angDiff(want, f.yaw), -speed * dt, speed * dt);
  if (bat && f.whirl >= 0) {
    // (sie rollt um die Längsachse: das steckt in den Bildern)
    f.whirl += dt;
    if (f.whirl >= ROLL || e.state !== S_CHASE || f.hurtT > 0 || e.daze > 0) f.whirl = -1;
  } else if (butcher && f.whirl >= 0 && f.flees) {
    // er dreht sich einmal ganz mit dem Haken herum, immer schneller, und lässt los, wenn er den Spieler wieder vor sich hat
    const k = clamp(1 - (hurlAt(e) - e.t) / HAMMER, 0, 1);
    turned = f.from + f.sweep * k * (0.6 + 0.4 * k) - f.yaw;
    if (e.state !== S_WINDUP || e.act !== 1 || e.daze > 0) {
      f.whirl = -1;
      f.flees = false;
      turned = e.state === S_RECOVER ? angDiff(foe, f.yaw) : 0;
    }
  } else if (f.whirl >= 0) {
    f.whirl += dt;
    const k = clamp(f.whirl / WHIRL, 0, 1);
    turned = f.from + f.sweep * k * k * (3 - 2 * k) - f.yaw;
    // (wer ausholt oder getroffen wird, landet auf der Stelle)
    if (k >= 1 || e.state !== S_CHASE || f.hurtT > 0 || e.daze > 0) {
      f.whirl = -1;
      f.ph = 0;
    }
  }
  if (butcher && f.whirl < 0 && e.state === S_WINDUP && e.act === 1 && e.daze <= 0 && e.t > hurlAt(e) - HAMMER) {
    f.whirl = 0;
    f.flees = true;
    f.from = f.yaw;
    f.sweep = TURN + angDiff(foe, f.yaw);
    g.sfx.play(whoosh(g.volAt(e.x, e.z) * 0.8));
  }
  f.yaw += turned;

  // ---- und in welchem Gang er läuft; der Schritt folgt dem Weg, damit kein Fuß rutscht
  if (stony) {
    // er läuft nicht, er fliegt: die Flügel schlagen nach der Uhr, und er legt sich dorthin, wohin es ihn zieht
    const c = Math.cos(f.yaw),
      s = Math.sin(f.yaw);
    const ahead = mx * c + mz * s,
      left = mx * s - mz * c;
    f.gait = f.pace < 0.22 ? '' : Math.abs(left) > Math.abs(ahead) ? 'seit' : ahead > 0 ? 'rennen' : 'gehen';
    if (f.gait === 'seit') f.turns = left > 0 ? 0 : 1;
    f.ph += dt * (f.bare ? BEAT_LAME : BEAT);
  } else if (wisp) {
    // auch das Irrlicht fliegt: es schwimmt mit dem Rückgrat und legt sich in seine Schlangenlinien
    f.gait = f.pace < 0.22 ? '' : Math.abs(turned) > LEAN * dt ? 'seit' : f.pace > 1.6 ? 'rennen' : 'gehen';
    if (f.gait === 'seit') f.turns = turned < 0 ? 0 : 1;
    f.ph += dt * FLIT;
  } else if (bat) {
    // auch sie fliegt nach der Uhr. Hat sie den Spieler zur Seite, legt sie sich in die Kurve und sieht zu ihm hin
    const off = angDiff(foe, f.yaw),
      wide = Math.abs(off);
    f.gait = f.whirl >= 0 ? 'wirbel' : e.state === S_RECOVER && e.struck ? 'flucht' : f.pace < 0.3 ? '' : wide > (f.gait === 'seit' ? 0.5 : 0.7) && wide < (f.gait === 'seit' ? 2.75 : 2.6) ? 'seit' : f.pace > (f.gait === 'rennen' ? 1.8 : 2.2) ? 'rennen' : 'gehen';
    if (f.gait === 'seit') f.turns = off < 0 ? 0 : 1;
    f.ph += dt * (lost(e) ? FLAP_LOST : f.gait === 'flucht' || f.gait === '' ? FLAP_HARD : FLAP);
  } else if (mummer) {
    // er berührt den Boden nicht: was er tut, hängt nur an der Musik – und die ist für alle dieselbe
    const gap = Math.hypot(e.x - g.x, e.z - g.z);
    f.wheel = f.pace < 0.12 && e.state === S_CHASE ? f.wheel + dt : 0;
    f.gait = f.wheel > STALLED ? '' : e.state !== S_RECOVER && gap < REACHING[f.gait === 'rennen' ? 1 : 0] ? 'rennen' : 'gehen';
    f.ph = f.gait === 'rennen' ? g.time * 1.7 + e.seed : g.time * BARS;
    const beat = Math.floor(g.time * BARS * 3);
    if (gap < HEARD && beat !== chimed && e.state !== S_SPAWN) {
      const vol = (1 - gap / HEARD) * 0.8;
      chimed = beat;
      g.sfx.play(chime(vol, beat, 1));
      if (beat % 3 === 0) g.sfx.play(jingle(vol * 0.7, 3));
    }
  } else if (toad) {
    // zum Spieler hin und von ihm weg hüpft sie; umkreist sie ihn, kriecht sie, den Kopf zu ihm gedreht
    const off = angDiff(foe, f.yaw),
      wide = Math.abs(off);
    f.gait = f.pace < 0.2 ? '' : f.pace > HOPS[f.gait === 'rennen' ? 1 : 0] ? 'rennen' : wide > (f.gait === 'seit' ? 0.4 : 0.6) && wide < 2.6 ? 'seit' : 'gehen';
    if (f.gait === 'seit') f.turns = off < 0 ? 0 : 1;
    const ph = f.ph;
    f.ph += d / ((f.gait && who.stride[f.gait]) || 1);
    if (f.gait === 'rennen' && Math.floor(ph) !== Math.floor(f.ph)) g.sfx.play(plop(g.volAt(e.x, e.z) * 0.7));
    // ab und zu ruft sie aus ihrem Brunnen – und manchmal antwortet ihr etwas
    const call = Math.floor((g.time + e.seed * 5) * CALLS);
    if (call !== f.cue && f.cue !== 9 && e.state === S_CHASE) g.sfx.play(dice(e.seed, call) < 0.35 ? chorus(g.volAt(e.x, e.z) * 0.8, 3) : unk(g.volAt(e.x, e.z), Math.floor(dice(e.seed, 4) * 5) - 2));
    f.cue = call;
  } else if (prince) tread(g, e, d, yields);
  else if (f.whirl >= 0) f.gait = 'wirbel';
  else if (f.pace < 0.22) f.gait = '';
  else if (hound) {
    // hat er einen zur Seite, trabt er um ihn herum und dreht ihm den Kopf nach; sonst galoppiert er, oder er schleicht
    const off = angDiff(foe, f.yaw);
    f.gait = Math.abs(off) > (f.gait === 'seit' ? 0.5 : 0.75) && Math.hypot(g.x - e.x, g.z - e.z) < 8 ? 'seit' : f.pace > (f.gait === 'rennen' ? 1.4 : 1.8) ? 'rennen' : 'gehen';
    if (f.gait === 'seit') f.turns = off > 0 ? 0 : 1;
    const ph = f.ph;
    f.ph += d / who.stride[f.gait]!;
    // die Kette klirrt mit
    if (Math.floor(ph) !== Math.floor(f.ph) && Math.abs(g.time - clinked) > CLINK_GAP) {
      clinked = g.time;
      g.sfx.play(clink(g.volAt(e.x, e.z) * 0.6));
    }
  } else if (fiend) {
    const off = Math.abs(angDiff(foe, f.yaw)),
      gap = Math.hypot(g.x - e.x, g.z - e.z);
    const back = f.pace > 0.45 && mx * Math.cos(foe) + mz * Math.sin(foe) < -0.5 * d;
    f.gait =
      back && !f.flees && gap < GAZE ? 'vor'
      : gap < GAZE && off > 2.1 ? 'flucht'
      : gap < GAZE && off > (f.gait === 'seit' ? 0.5 : 0.75) ? 'seit'
      : f.pace > (f.gait === 'rennen' ? 1.1 : 1.35) ? 'rennen'
      : 'gehen';
    // (steht der Spieler links von ihm?)
    if (f.gait === 'flucht' || f.gait === 'seit') f.turns = angDiff(foe, f.yaw) < 0 ? 0 : 1;
    f.ph += (f.gait === 'vor' ? -d : d) / who.stride[f.gait]!;
  } else if (knight) {
    // von weitem rennt er und schleift das Schwert hinter sich her; die letzten Schritte geht er hinter dem Schild. Hat er den nicht mehr, tobt er.
    // Dabei schiebt er mal die eine, mal die andere Schulter vor, und manchmal wirbelt er einmal um sich selbst (im zweiten Leben öfter).
    const gap = Math.hypot(g.x - e.x, g.z - e.z);
    const beat = Math.floor(g.time * 0.85 + e.seed),
      k = dice(e.seed, beat);
    const near = gap < SHIELDED[f.gait === 'vor' || f.gait === 'seit' ? 1 : 0];
    f.gait = f.pace < (f.gait === 'gehen' ? TRUDGE + 0.25 : TRUDGE) ? 'gehen' : near && k < (f.bare ? 0.5 : 0.7) ? 'seit' : f.bare ? 'toben' : near ? 'vor' : 'rennen';
    if (f.gait === 'seit') f.turns = Math.floor(k * 1000) & 1;
    if (beat !== f.whim && f.whim !== 0 && gap > ROOM && f.gait !== 'gehen' && e.state === S_CHASE && f.hurtT <= 0 && e.daze <= 0 && k > (f.bare ? 0.45 : 0.72)) {
      f.whirl = 0;
      f.from = f.yaw;
      f.sweep = -TURN;
      g.sfx.play(whoosh(g.volAt(e.x, e.z) * 0.7));
    }
    f.whim = beat;
    const ph = f.ph;
    f.ph += d / who.stride[f.gait]!;
    if (f.gait === 'rennen' && Math.floor(ph * 2) !== Math.floor(f.ph * 2)) scratch(g, e);
  } else if (butcher) {
    // er stampft geradewegs heran und schleift den Haken nach; mal schiebt er die eine Flanke vor, mal die andere; und ist noch Platz, wetzt er sein Beil
    const gap = Math.hypot(g.x - e.x, g.z - e.z);
    const beat = Math.floor(g.time * 0.62 + e.seed),
      k = dice(e.seed, beat);
    f.gait = f.pace < (f.gait === 'gehen' ? 1.35 : 1.1) ? 'gehen' : k < (gap < WHETTING ? 0.78 : 0.58) && gap < FLANKING ? 'seit' : k > 0.74 && gap > WHETTING ? 'vor' : 'rennen';
    if (f.gait === 'seit') f.turns = Math.floor(k * 1000) & 1;
    // überlegt er es sich anders, dreht er sich einmal ganz herum und zieht den Haken im Kreis über den Boden (kurz bevor er ihn wirft, nicht)
    if (beat !== f.whim && f.whim !== 0 && gap > ROOM && f.gait !== 'gehen' && e.state === S_CHASE && f.hurtT <= 0 && e.daze <= 0 && e.fuse > WHIRL && dice(e.seed, beat + 50) < 0.6) {
      f.whirl = 0;
      f.flees = false;
      f.from = f.yaw;
      f.sweep = TURN + angDiff(f.gait === 'seit' ? foe + (f.turns ? -ABEAM : ABEAM) : foe, f.yaw);
      scrabble(g, e);
    }
    f.whim = beat;
    const ph = f.ph;
    f.ph += d / who.stride[f.gait]!;
    if (Math.floor(ph * 2 - 0.16) !== Math.floor(f.ph * 2 - 0.16)) {
      const vol = g.volAt(e.x, e.z);
      g.sfx.stomp(vol * 0.7);
      if (f.gait === 'vor') g.sfx.play(whet(vol * 0.8));
      else if (f.gait !== 'seit' || f.turns) scrabble(g, e);
    }
  } else if (widow) {
    // sie geht nicht, sie schwebt: Haar und Hemd wogen nach der Uhr, umso hastiger, je schneller sie treibt
    const off = angDiff(foe, f.yaw),
      wide = Math.abs(off);
    f.gait =
      f.whirl >= 0 ? 'wirbel'
      : f.pace < ADRIFT ? ''
      : wide > (f.gait === 'flucht' ? AWAY - 0.25 : AWAY) ? 'flucht'
      : wide > (f.gait === 'seit' ? SIDELONG - 0.2 : SIDELONG) ? 'seit'
      : f.pace > (f.gait === 'rennen' ? 0.9 : 1.15) ? 'rennen'
      : 'gehen';
    if (f.gait === 'flucht' || f.gait === 'seit') f.turns = off < 0 ? 0 : 1;
    const ph = f.ph;
    f.ph += dt * (SWAY + SWAY_PACE * f.pace);
    const beat = Math.floor(f.ph);
    if (beat !== Math.floor(ph) && e.state === S_CHASE && f.rump < 0 && dice(e.seed, beat) < SOBS) g.sfx.play(sob(g.volAt(e.x, e.z)));
  } else if (mare) {
    // solange ihn keiner sieht, schleicht er auf Zehenspitzen – ertappt rennt er los. Will er in den Rücken des Spielers, zieht er den Mantel zwischen sich und ihn
    const off = angDiff(foe, f.yaw),
      wide = Math.abs(off);
    f.gait =
      f.whirl >= 0 ? 'wirbel'
      : f.pace < ADRIFT ? ''
      : e.veil < 0.5 && wide < BACKS ? 'rennen'
      : wide > (f.gait === 'flucht' ? BACKS - 0.2 : BACKS) ? 'flucht'
      : wide > (f.gait === 'seit' ? SIDELONG - 0.2 : SIDELONG) ? 'seit'
      : 'gehen';
    if (f.gait === 'flucht' || f.gait === 'seit') f.turns = off < 0 ? 0 : 1;
    f.ph += d / ((f.gait && who.stride[f.gait]) || 1);
    // der gestohlene Wecker tickt: gut zwei Schläge in der Sekunde, Schritt hin oder her
    const gap = Math.hypot(e.x - g.x, e.z - g.z);
    const beat = Math.floor((g.time + e.seed) * 2.6);
    if (gap < TICKING && beat !== f.cue && Math.abs(g.time - ticked) > TICK_GAP) {
      ticked = g.time;
      g.sfx.play(tick((1 - gap / TICKING) * 0.8, (beat & 1) === 1));
    }
    f.cue = beat;
  } else if (monk || snake) {
    // er hält Abstand: im Bogen um den Spieler schlurft er seitwärts, kommt der zu nah, rennt er davon und schaut über die Schulter zurück (der Basilisk gleitet, und er schaut über den eigenen Rücken)
    const off = angDiff(foe, f.yaw),
      wide = Math.abs(off);
    f.gait = wide > (f.gait === 'flucht' ? AWAY - 0.25 : AWAY) ? 'flucht' : wide > (f.gait === 'seit' ? SIDELONG - 0.2 : SIDELONG) ? 'seit' : f.pace > (f.gait === 'rennen' ? 1.1 : 1.35) ? 'rennen' : 'gehen';
    if (f.gait === 'flucht' || f.gait === 'seit') f.turns = off < 0 ? 0 : 1;
    const ph = f.ph;
    f.ph += d / who.stride[f.gait]!;
    if (snake) {
      const beat = Math.floor(f.ph);
      if (beat !== Math.floor(ph) && dice(e.seed, beat) < SCRAPE) g.sfx.play(slither(g.volAt(e.x, e.z)));
    }
    // bei jedem zweiten Schritt ächzt das Joch
    else if (!f.bare && Math.floor(ph) !== Math.floor(f.ph)) g.sfx.play(sway(g.volAt(e.x, e.z) * 0.7));
  } else {
    const c = Math.cos(f.yaw),
      s = Math.sin(f.yaw);
    const ahead = mx * c + mz * s,
      left = mx * s - mz * c;
    let sign = 1;
    if (e.post) f.gait = 'gehen';
    else if (e.act === 0 || !(gunner || dandy || maw || e.type === 'merc')) f.gait = 'rennen';
    else if (!(gunner || dandy || maw) || Math.abs(ahead) > Math.abs(left)) {
      f.gait = 'vor';
      sign = Math.sign(ahead);
    } else {
      f.gait = 'seit';
      sign = Math.sign(left);
    }
    const ph = f.ph;
    f.ph += (sign * d) / who.stride[f.gait]!;
    // der Söldner: man hört die Sporen, bevor man ihn sieht
    if (e.type === 'merc' && Math.floor(ph * 2 - 0.16) !== Math.floor(f.ph * 2 - 0.16)) g.sfx.spur(g.volAt(e.x, e.z));
    if (bloat && Math.floor(ph * 2 - 0.16) !== Math.floor(f.ph * 2 - 0.16)) g.sfx.play(slosh(g.volAt(e.x, e.z) * 0.5));
    // Brecher und Koloss: jeder Schritt ist zu hören, und unter der Sohle staubt es
    if ((e.type === 'heavy' || brute) && f.gait === 'rennen' && Math.floor(ph * 2 - 0.16) !== Math.floor(f.ph * 2 - 0.16)) {
      g.sfx.stomp(g.volAt(e.x, e.z));
      const foot = Math.floor(f.ph * 2 - 0.16) & 1 ? -0.1 : 0.1;
      for (let k = 0; k < 4; k++) {
        const a = k * 1.7 + f.ph;
        g.parts.spawn(e.x + c * 0.22 + s * foot, e.y + 0.03, e.z + s * 0.22 - c * foot, Math.cos(a) * 0.6, 0.35 + 0.1 * k, Math.sin(a) * 0.6, 0.35, 0.036, DIRT, 2, 0);
      }
    }
  }
}

/** Die Blutschwinge weiß gerade nicht, wo oben ist: betäubt, oder sie hat ihn verfehlt */
const lost = (e: Enemy): boolean => e.daze > 0 || (e.state === S_RECOVER && !e.struck);

/** Hat die Blutschwinge zugebissen, füllt sich ihr Beutel – und sie tropft. */
function feast(g: Game, e: Enemy, dt: number): void {
  const f = figureOf(e);
  if (!f.bare) {
    if (!e.struck || (e.state !== S_LEAP && e.state !== S_RECOVER)) return;
    f.bare = true;
    f.puff = 0;
    g.sfx.play(gulp(g.volAt(e.x, e.z)));
  }
  f.puff -= dt;
  if (f.puff > 0 || Math.hypot(e.x - g.x, e.z - g.z) > 12) return;
  const n = dice(e.seed, Math.floor(g.time * 20));
  // (kurz nach dem Biss schneller)
  f.puff = (e.state === S_CHASE ? 0.34 : 0.07) * (0.6 + n);
  g.parts.spawn(e.x + (n - 0.5) * 0.12, e.y + 0.42, e.z + (0.5 - n) * 0.12, e.vx * 0.3, -0.2, e.vz * 0.3, 1.1, n > 0.6 ? 0.045 : 0.032, GORE, 8, 0);
}

/** Die Schwertspitze des Wiedergängers fährt über den Stein: Funken. */
function scratch(g: Game, e: Enemy): void {
  if (Math.hypot(e.x - g.x, e.z - g.z) > 14) return;
  const f = figureOf(e);
  const c = Math.cos(f.yaw),
    s = Math.sin(f.yaw);
  // (so weit hinter ihm und rechts von ihm schleift sie: art/wiedergaenger.ts, charge)
  const x = e.x - c * 0.54 - s * 0.36,
    z = e.z - s * 0.54 + c * 0.36;
  const n = Math.floor(f.ph * 2);
  for (let i = 0; i < 4; i++) {
    const v = dice(e.seed, n * 7 + i),
      w = dice(e.seed, n * 7 + i + 90) - 0.5;
    g.parts.spawn(x, e.y + 0.03, z, -c * (0.5 + v) + w * 0.9, 0.5 + 1.1 * v, -s * (0.5 + v) - w * 0.9, 0.3, 0.022, i % 2 ? EMBER : STEELY, 6, 0.4);
  }
  if (Math.abs(g.time - dragged) > DRAG_GAP) {
    dragged = g.time;
    g.sfx.play(drag(g.volAt(e.x, e.z) * 0.6));
  }
}

/** Dem Wiedergänger ohne Kopf schlägt das Licht aus dem Hals, und Funken davon steigen auf. */
function smoulder(g: Game, e: Enemy, dt: number): void {
  const f = figureOf(e);
  if (!f.bare || e.state === S_SPAWN) return;
  f.puff -= dt;
  if (f.puff > 0 || Math.hypot(e.x - g.x, e.z - g.z) > 12) return;
  const n = dice(e.seed, Math.floor(g.time * 20)),
    m = dice(e.seed, Math.floor(g.time * 20) + 500);
  f.puff = 0.1 + 0.12 * n;
  g.parts.spawn(e.x + (n - 0.5) * 0.12, e.y + 1.02, e.z + (m - 0.5) * 0.12, (m - 0.5) * 0.3 - e.vx * 0.1, 0.6 + 0.6 * n, (n - 0.5) * 0.3 - e.vz * 0.1, 0.5, 0.026, CORPSE, -0.5, 1);
}

/** Der Wiedergänger steht auf, und was er in der Eile vergisst, bleibt liegen: Schild, Harnisch, Umhang, ein Schulterstück. */
function strew(g: Game, e: Enemy): Body {
  const f = figureOf(e);
  g.sfx.play(clank(g.volAt(e.x, e.z) * 0.5));
  return { who: WIEDERGAENGER, x: e.x, y: e.y, z: e.z, vx: 0, vz: 0, yaw: f.yaw, move: 'hut', t: 0, seed: e.seed, down: false, end: GEAR_LIE };
}

/** Schinder: so viele Sekunden nach dem Ausholen fliegt der Haken (in Raserei eher: ai/flayer.ts) */
const hurlAt = (e: Enemy): number => HOOK_WINDUP * (e.mark === 'haste' || e.frenzy > 0 ? 0.75 : 1);

/** Der Schinder und seine Kette: fliegt der Haken, sitzt er, kommt er leer zurück? Reißt sie ihm (oder verliert er das Gleichgewicht), während er zieht, sitzt er auf dem Hosenboden. */
function hoist(g: Game, e: Enemy, dt: number): void {
  const f = figureOf(e);
  const held = f.chain === HAUL.caught || f.chain === HAUL.back;
  f.chain = HAUL.none;
  if (e.state === S_RECOVER && e.act === 1) for (const h of g.flayer.hooks) if (h.owner === e) f.chain = h.state === 0 ? HAUL.out : h.state === 1 ? HAUL.caught : HAUL.back;
  if (e.daze > 0 && held && f.rump < 0) {
    f.rump = 0;
    f.sits = e.daze;
    f.hurtT = 0;
    g.sfx.play(rump(g.volAt(e.x, e.z)));
  } else if (f.rump >= 0) {
    const down = f.rump < 0.2;
    f.rump += dt;
    if (down && f.rump >= 0.2) {
      // er schlägt auf: es staubt nach allen Seiten
      for (let k = 0; k < 9; k++) {
        const a = k * 0.7 + e.seed;
        g.parts.spawn(e.x - Math.cos(f.yaw) * 0.3 + Math.cos(a) * 0.3, e.y + 0.04, e.z - Math.sin(f.yaw) * 0.3 + Math.sin(a) * 0.3, Math.cos(a) * 1.1, 0.5 + 0.5 * dice(e.seed, k), Math.sin(a) * 1.1, 0.5, 0.045, DIRT, 2.5, 0);
      }
    }
    if (e.daze <= 0) f.rump = -1;
  }
  if (f.chain === HAUL.caught || f.chain === HAUL.back) {
    const was = f.ph;
    f.ph += dt * (f.chain === HAUL.caught ? HANDS : HANDS_FREE);
    if (f.chain === HAUL.caught && Math.floor(was * 2) !== Math.floor(f.ph * 2)) g.sfx.play(heave(g.volAt(e.x, e.z)));
  }
}

/** Der Haken holpert hinter dem Schinder über das Pflaster: ein paar Funken, ein Rasseln. */
function scrabble(g: Game, e: Enemy): void {
  const gap = Math.hypot(e.x - g.x, e.z - g.z);
  if (gap > 14) return;
  const f = figureOf(e);
  const c = Math.cos(f.yaw),
    s = Math.sin(f.yaw);
  // (so weit hinter ihm und links von ihm liegt er: art/schinder.ts, trudge)
  const x = e.x - c * 0.48 + s * 0.48,
    z = e.z - s * 0.48 - c * 0.48;
  const n = Math.floor(f.ph * 2);
  for (let i = 0; i < 3; i++) {
    const v = dice(e.seed, n * 5 + i),
      w = dice(e.seed, n * 5 + i + 90) - 0.5;
    g.parts.spawn(x, e.y + 0.03, z, -c * (0.4 + v) + w * 0.8, 0.4 + 0.9 * v, -s * (0.4 + v) - w * 0.8, 0.28, 0.022, i & 1 ? EMBER : STEELY, 6, 0.4);
  }
  if (Math.abs(g.time - trawled) > TRAWL_GAP) {
    trawled = g.time;
    g.sfx.play(trawl(g.volAt(e.x, e.z) * 0.7));
  }
}

/** Dem Schinder reißt der Balg vom Buckel: er bläht sich auf, segelt davon – und darunter ist er ganz rot. */
function skin(g: Game, e: Enemy): Body {
  const f = figureOf(e);
  const c = Math.cos(f.yaw),
    s = Math.sin(f.yaw);
  f.hurtT = HURT.si * 1.8;
  for (let i = 0; i < 22; i++) {
    const a = i * 2.4 + e.seed,
      v = 0.6 + 1.5 * dice(e.seed, i + 20);
    g.parts.spawn(e.x - c * 0.2, e.y + 0.95, e.z - s * 0.2, Math.cos(a) * v - c * 0.7, 0.9 + 1.8 * dice(e.seed, i + 40), Math.sin(a) * v - s * 0.7, 0.9, i % 3 ? 0.045 : 0.07, i % 4 ? GORE : FLESH, 8, 0.3);
  }
  g.sfx.play(flay(g.volAt(e.x, e.z)));
  // schräg nach hinten weg: man soll sehen, wie er sich noch einmal aufbläht
  const k = dice(e.seed, 31) - 0.5;
  const way = Math.atan2(e.z - g.z, e.x - g.x) + Math.sign(k) * (0.8 + Math.abs(k) * 0.9);
  return { who: SCHINDER, x: e.x, y: e.y, z: e.z, vx: Math.cos(way) * 1.5, vz: Math.sin(way) * 1.5, yaw: way + Math.PI, move: 'hut', t: 0, seed: e.seed, down: false, end: PELT_LIE };
}

/** Dem Glöckner bricht das Joch: Dach und Balken stürzen hinter ihm zusammen, die Krähe fliegt davon, und die Glocke fällt ihm über den Kopf. */
function cave(g: Game, e: Enemy): Body {
  const f = figureOf(e);
  const c = Math.cos(f.yaw),
    s = Math.sin(f.yaw);
  f.hurtT = 0;
  // (läutet er gerade, hat er dafür keine Zeit)
  if (e.state === S_CHASE) f.rump = 0;
  for (let i = 0; i < 20; i++) {
    const a = i * 2.4 + e.seed,
      v = 0.5 + 1.3 * dice(e.seed, i + 20);
    g.parts.spawn(e.x - c * 0.1, e.y + 1.15, e.z - s * 0.1, Math.cos(a) * v, 0.8 + 1.6 * dice(e.seed, i + 40), Math.sin(a) * v, 0.9, i % 3 ? 0.04 : 0.065, i % 4 ? SPLINTER : i & 1 ? BRASS : MOSS, 8, 0.3);
  }
  const vol = g.volAt(e.x, e.z);
  g.sfx.play(yokeBreak(vol));
  g.sfx.play(caw(vol * 0.8));
  return { who: GLOECKNER, x: e.x, y: e.y, z: e.z, vx: 0, vz: 0, yaw: f.yaw, move: 'hut', t: 0, seed: e.seed, down: false, end: ROOF_LIE };
}

/** Dem Klageweib reißt es den Schleier herunter: er fliegt hoch, breitet sich aus und sinkt hinter ihr herab, Rosenblätter regnen – und sie schlägt die Hände vors Gesicht. */
function bareFace(g: Game, e: Enemy): Body {
  const f = figureOf(e);
  f.hurtT = 0;
  f.whirl = -1;
  // (holt sie gerade Luft, hat sie dafür keine Zeit)
  if (e.state === S_CHASE) f.rump = 0;
  for (let i = 0; i < 18; i++) {
    const a = i * 2.4 + e.seed,
      v = 0.3 + 0.9 * dice(e.seed, i + 20);
    g.parts.spawn(e.x, e.y + 1.25, e.z, Math.cos(a) * v, 0.7 + 1.3 * dice(e.seed, i + 40), Math.sin(a) * v, 1.3, i % 3 ? 0.032 : 0.05, i % 3 ? PETAL : CRAPE, 2.6, 0.1);
  }
  g.sfx.play(unveil(g.volAt(e.x, e.z)));
  const way = Math.atan2(e.z - g.z, e.x - g.x) + (dice(e.seed, 31) - 0.5) * 1.6;
  return { who: KLAGEWEIB, x: e.x, y: e.y, z: e.z, vx: Math.cos(way) * 1.1, vz: Math.sin(way) * 1.1, yaw: f.yaw, move: 'hut', t: 0, seed: e.seed, down: false, end: GOWN_LIE };
}

/** Dem Basilisken springen die Nieten: Band und Klappen fliegen davon, Funken und Rost – und er windet sich und sieht zum ersten Mal ohne sie. */
function unblind(g: Game, e: Enemy): Body {
  const f = figureOf(e);
  f.hurtT = 0;
  f.whirl = -1;
  // (starrt er gerade, hat er dafür keine Zeit)
  if (e.state === S_CHASE) f.rump = 0;
  for (let i = 0; i < 20; i++) {
    const a = i * 2.4 + e.seed,
      v = 0.7 + 1.5 * dice(e.seed, i + 20);
    g.parts.spawn(e.x + Math.cos(a) * 0.1, e.y + 1.05, e.z + Math.sin(a) * 0.1, Math.cos(a) * v, 0.9 + 1.7 * dice(e.seed, i + 40), Math.sin(a) * v, 0.6, i % 3 ? 0.03 : 0.045, i % 3 === 0 ? EMBER : i % 3 === 1 ? RUST : SHARD, 7, 0.3);
  }
  g.sfx.play(rivets(g.volAt(e.x, e.z)));
  return { who: BASILISK, x: e.x, y: e.y, z: e.z, vx: 0, vz: 0, yaw: f.yaw, move: 'hut', t: 0, seed: e.seed, down: false, end: IRON_LIE };
}

/** Dem Alb fliegt die Mütze vom Kopf, und darunter sind lauter Augen, die noch nie geschlafen haben. */
function rouse(g: Game, e: Enemy): Body {
  const f = figureOf(e);
  f.whirl = -1;
  if (e.state === S_CHASE) {
    f.hurtT = 0;
    f.rump = 0;
  }
  for (let i = 0; i < 18; i++) {
    const a = i * 2.4 + e.seed,
      v = 0.6 + 1.3 * dice(e.seed, i + 20);
    g.parts.spawn(e.x + Math.cos(a) * 0.08, e.y + 1.05, e.z + Math.sin(a) * 0.08, Math.cos(a) * v, 0.8 + 1.6 * dice(e.seed, i + 40), Math.sin(a) * v, 0.7, i % 3 ? 0.028 : 0.04, i % 3 === 0 ? STARLIT : i % 3 === 1 ? WOOLLY : DUSK, i % 3 === 0 ? 1.5 : 4, i % 3 === 0 ? 1 : 0);
  }
  g.sfx.play(wideAwake(g.volAt(e.x, e.z)));
  return { who: ALB, x: e.x, y: e.y, z: e.z, vx: 0, vz: 0, yaw: f.yaw, move: 'hut', t: 0, seed: e.seed, down: false, end: CAP_LIE };
}

/** Dem Schemen springt die halbe Maske ab, und dahinter ist es hell. */
function deface(g: Game, e: Enemy): Body {
  const f = figureOf(e);
  if (e.state === S_CHASE) {
    f.hurtT = 0;
    f.rump = 0;
  }
  const y = e.y + e.def.fly + 1;
  for (let i = 0; i < 18; i++) {
    const a = i * 2.4 + e.seed,
      v = 0.6 + 1.3 * dice(e.seed, i + 20);
    g.parts.spawn(e.x + Math.cos(a) * 0.08, y, e.z + Math.sin(a) * 0.08, Math.cos(a) * v, 0.6 + 1.5 * dice(e.seed, i + 40), Math.sin(a) * v, 0.7, i % 3 ? 0.032 : 0.028, i % 3 ? MOTLEY[i % 2 ? 1 : 2] : SPECTRAL, i % 3 ? 5 : 0.4, i % 3 ? 0 : 1);
  }
  g.sfx.play(splitMask(g.volAt(e.x, e.z)));
  return { who: SCHEMEN, x: e.x, y: e.y, z: e.z, vx: 0, vz: 0, yaw: Math.atan2(g.z - e.z, g.x - e.x), move: 'hut', t: 0, seed: e.seed, down: false, end: MASK_LIE, face: f.turns };
}

/** Der Unke reißt die Krone ab, ein Auge springt heraus, und aus den Waben fällt, was noch nicht so weit war. */
function depose(g: Game, e: Enemy): Body {
  const f = figureOf(e);
  if (e.state === S_CHASE) {
    f.hurtT = 0;
    f.rump = 0;
  }
  for (let i = 0; i < 22; i++) {
    const a = i * 2.4 + e.seed,
      v = 0.6 + 1.5 * dice(e.seed, i + 20);
    g.parts.spawn(e.x + Math.cos(a) * 0.12, e.y + 0.6, e.z + Math.sin(a) * 0.12, Math.cos(a) * v, 0.9 + 1.8 * dice(e.seed, i + 40), Math.sin(a) * v, 0.7, i % 3 ? 0.04 : 0.03, i % 5 === 0 ? GILT : i % 3 === 0 ? PALLID : BROTHY, 7, i % 5 === 0 ? 0.6 : 0.2);
  }
  g.sfx.play(uncrown(g.volAt(e.x, e.z)));
  return { who: UNKE, x: e.x, y: e.y, z: e.z, vx: 0, vz: 0, yaw: f.yaw, move: 'hut', t: 0, seed: e.seed, down: false, end: CROWN_LIE };
}

// ---- Fürst

/** Ein Kranz aus Staub und Splittern um eine Stelle: ahead vor ihm, r weit, n Stück */
function rubbleRing(g: Game, e: Enemy, ahead: number, r: number, n: number, up: number, salt: number): void {
  const f = figureOf(e);
  const x = e.x + Math.cos(f.yaw) * ahead,
    z = e.z + Math.sin(f.yaw) * ahead;
  for (let i = 0; i < n; i++) {
    const a = i * 2.4 + e.seed,
      v = 0.8 + 1.8 * dice(e.seed, i + salt);
    g.parts.spawn(x + Math.cos(a) * r, e.y + 0.06, z + Math.sin(a) * r, Math.cos(a) * v, up * (0.5 + dice(e.seed, i + salt + 40)), Math.sin(a) * v, 0.8, i % 4 ? 0.05 : 0.08, i % 3 === 0 ? SMOKE : i % 3 === 1 ? DIRT : RUBBLE, 7, 0.3);
  }
}

/** Er erscheint: Zwei Pranken brechen aus dem Boden, und daran zieht er sich hoch. */
function emerge(g: Game, e: Enemy): void {
  const f = figureOf(e);
  f.cue = 0;
  f.wait = 0;
  f.turns = g.lord.kind;
  f.yaw = Math.atan2(g.z - e.z, g.x - e.x);
  if (f.demo) return;
  g.sfx.play(unearthed(g.volAt(e.x, e.z)));
  rubbleRing(g, e, 0.3, 0.5, 34, 3.4, 60);
}

/** Er hebt an: welcher Zauber das wird – und wie das klingt. */
function conjure(g: Game, e: Enemy): void {
  const f = figureOf(e),
    vol = g.volAt(e.x, e.z);
  if (e.act === ACT_BLINK) {
    g.sfx.play(gulped(vol));
    return;
  }
  const l = g.lord;
  f.sits = l.windup(e);
  f.glee = false;
  f.shots = 0;
  // (was vom Himmel fällt, ruft er herab – steht der Spieler unter einem Dach, holt er es aus dem Boden)
  const above = l.frost || l.tech || ((l.storm || l.hell) && g.arena.openSky(g.x, g.z));
  f.chain = e.act === ACT_FAN ? SPELLS.scream : e.act === ACT_SUMMON ? SPELLS.veil : e.act === ACT_RING && !above ? SPELLS.pound : SPELLS.call;
  g.sfx.play(f.chain === SPELLS.scream ? chainPull(vol) : f.chain === SPELLS.pound ? bellow(vol * 0.8, f.sits) : f.chain === SPELLS.veil ? shroud(vol) : invoke(vol));
}

/** ... und lässt es los. again = die Nachsalve */
function unleash(g: Game, e: Enemy, again: boolean): void {
  const f = figureOf(e),
    vol = g.volAt(e.x, e.z);
  if (again) f.shots = 1;
  else f.glee = e.volley > 0;
  if (f.chain === SPELLS.scream) g.sfx.play(wailing(vol, again ? 0.4 : 0.6));
  else if (f.chain === SPELLS.veil) g.sfx.play(shroud(vol, true));
  else if (f.chain === SPELLS.pound) {
    // zwei Fäuste, ein Boden
    g.sfx.play(quake(vol));
    rubbleRing(g, e, 0.9, 0.34, 30, 3, again ? 160 : 100);
    g.shake = Math.min(2.5, g.shake + 0.9 / (1 + 0.12 * Math.hypot(e.x - g.x, e.z - g.z)));
  }
}

/** Sein Gang: Bei jedem Huf bebt es ein wenig. d = so weit seit dem letzten Bild, yields = er weicht rückwärts */
function tread(g: Game, e: Enemy, d: number, yields: boolean): void {
  const f = figureOf(e),
    was = f.gait;
  const gap = Math.hypot(g.x - e.x, g.z - e.z),
    off = angDiff(Math.atan2(g.z - e.z, g.x - e.x), f.yaw),
    wide = Math.abs(off);
  f.gait = f.pace < 0.22 ? '' : yields && wide < 1 ? 'gehen' : wide > (was === 'flucht' ? AWAY - 0.25 : AWAY) ? 'flucht' : wide > (was === 'seit' ? 0.45 : 0.7) ? 'seit' : f.pace > (was === 'rennen' ? 1.5 : 1.8) ? 'rennen' : 'gehen';
  if (f.gait === '') return;
  if (f.gait === 'seit' || f.gait === 'flucht') f.flees = off > 0;
  const ph = f.ph;
  f.ph += (yields && f.gait === 'gehen' ? -d : d) / FUERST.stride[f.gait]!;
  if (Math.floor(ph * 2) !== Math.floor(f.ph * 2) && e.state === S_CHASE) {
    const vol = g.volAt(e.x, e.z);
    g.sfx.play(hoofbeat(vol, f.gait === 'rennen'));
    g.shake = Math.min(2.5, g.shake + 0.1 / (1 + 0.3 * gap));
    // (Staub unter dem Huf, der eben aufsetzt)
    const s = Math.floor(f.ph * 2) & 1 ? 0.24 : -0.24;
    const x = e.x + Math.sin(f.yaw) * s,
      z = e.z - Math.cos(f.yaw) * s;
    for (let i = 0; i < 4; i++) g.parts.spawn(x, e.y + 0.05, z, (dice(e.seed, f.ph * 7 + i) - 0.5) * 1.2, 0.4 + 0.5 * dice(e.seed, f.ph * 5 + i), (dice(e.seed, f.ph * 3 + i) - 0.5) * 1.2, 0.5, 0.05, i & 1 ? DIRT : SMOKE, 1.5, 0);
  }
  // ab und zu schnaubt er
  const beat = Math.floor(g.time * 0.3 + e.seed);
  if (beat !== f.whim && f.whim !== 0 && dice(e.seed, beat) < 0.6) g.sfx.play(snort(g.volAt(e.x, e.z)));
  f.whim = beat;
}

/** Das Horn bricht ihm ab, und mit ihm fliegt die Krone. Dem Gesicht reißen die Nähte. */
function dethrone(g: Game, e: Enemy): Body {
  const f = figureOf(e);
  for (let i = 0; i < 40; i++) {
    const a = i * 2.4 + e.seed,
      v = 0.8 + 2.2 * dice(e.seed, i + 20);
    g.parts.spawn(e.x + Math.cos(a) * 0.14, e.y + 1.9, e.z + Math.sin(a) * 0.14, Math.cos(a) * v, 0.6 + 2.6 * dice(e.seed, i + 40), Math.sin(a) * v, 0.9, i % 3 ? 0.045 : 0.07, i % 6 === 0 ? GILT : i % 3 === 0 ? MARROW : GORE, 8, i % 6 === 0 ? 0.6 : 0.2);
  }
  g.sfx.play(hornbreak(g.volAt(e.x, e.z)));
  g.shake = Math.min(2.5, g.shake + 0.6);
  return { who: FUERST, face: f.turns, x: e.x, y: e.y, z: e.z, vx: 0, vz: 0, yaw: f.yaw, move: 'hut', t: 0, seed: e.seed, down: false, end: HORN_LIE };
}

/** Welche Bewegung er gerade zeigt und welches Bild davon (noch ohne sein Gesicht). */
const reign: { move: MoveName; n: number } = { move: 'wache', n: 0 };
function reigns(e: Enemy, f: Figure, time: number): typeof reign {
  const show = (move: MoveName, n: number): typeof reign => {
    reign.move = move;
    reign.n = Math.max(0, Math.min(FUERST.span(move) - 1, Math.floor(n)));
    return reign;
  };
  if (e.state === S_SPAWN) {
    const move = e.spawnT > 0.8 ? 'haufen' : 'aufstehen';
    return show(move, (e.t / e.spawnT) * FUERST.span(move));
  }
  if (e.state === S_WINDUP && e.act === ACT_BLINK) return show('zerfall', (e.t / BLINK_TIME) * 8);
  if (e.state === S_WINDUP && e.daze <= 0) {
    const k = e.t / f.sits;
    let n = 0;
    while (n < WINDS.length && k >= WINDS[n]) n++;
    return show(WIND[f.chain], n > 5 ? 6 + (Math.floor(time * 22) & 1) : n);
  }
  if (e.state === S_RECOVER && e.daze <= 0) {
    const t = e.t,
      left = e.def.recover - t;
    if (f.chain === SPELLS.scream) {
      const hold = f.glee ? 0.4 : 0.27;
      return show('hieb', t < hold ? Math.floor(t * 18) % 3 : 3 + (t - hold) * 27);
    }
    if (f.chain === SPELLS.pound) {
      // (folgt noch ein Ring, holt er dazwischen gleich noch einmal aus)
      if (f.glee && t < AGAIN) return t < 0.12 ? show('schwung', t * 25) : show('quer', 2 + (t - 0.12) * 17);
      const s = f.glee ? t - AGAIN : t;
      return show('schwung', s < 0.18 ? s * 17 : f.glee ? 3 : 3 + (s - 0.18) * 18);
    }
    if (f.chain === SPELLS.veil) return show('maehen', 8 + (t / e.def.recover) * 8);
    return left > 0.12 || f.glee ? show('ruf', 8 + (Math.floor(t * 12) & 7)) : show('ruf', left > 0.06 ? 3 : 1);
  }
  if (e.daze > 0) return show('treffer', Math.floor(time * 3 + e.seed) & 1 ? 5 : 4);
  if (f.rump >= 0) return show('toben', (f.rump / RAGING) * 12);
  if (f.hurtT > 0) return show('treffer', f.hurtK * 2 + (f.hurtT < HURT.fu * 0.45 ? 1 : 0));
  if (f.gait) return show(f.gait, (Math.floor((f.ph - Math.floor(f.ph)) * 8) & 7) + ((f.gait === 'seit' || f.gait === 'flucht') && f.flees ? 8 : 0));
  // er steht und hat Zeit: Er atmet, krault dem Gesicht die Stirn, zieht an der Kette, damit es still ist
  return show('wache', [0, 1, 2, 3, 0, 1, 2, 3, 4, 4, 4, 0, 1, 5, 5][Math.floor((time * 0.2 + e.seed) * 15) % 15]);
}

/** Hat er die Flinte im Anschlag (oder lädt sie gerade)? */
const shotgun = (e: Enemy): boolean => e.act === 1 && e.state !== S_CHASE && (e.type === 'heavy' || e.type === 'merc');

/** Der Söldner lädt nach: 0 aufklappen, 1 die Hülsen springen, 2 zwei neue hinein, 3 zu. */
function reload(g: Game, e: Enemy, step: number): void {
  const f = figureOf(e);
  const vol = g.volAt(e.x, e.z);
  if (step === 1) {
    const c = Math.cos(f.yaw),
      s = Math.sin(f.yaw);
    const x = e.x + c * 0.22 - s * 0.08,
      z = e.z + s * 0.22 + c * 0.08;
    for (const k of [-1, 1]) {
      const v = dice(e.seed, ++f.shots);
      // zwei rote Hülsen im Bogen über die Schulter, jede zieht einen Rauchfaden
      g.parts.spawn(x, e.y + 0.74, z, -c * (0.7 + v) - s * k * 0.7, 2.5 + v, -s * (0.7 + v) + c * k * 0.7, 1.7, 0.055, CASE, 9, 0.4);
      g.parts.spawn(x, e.y + 0.74, z, -c * (0.6 + v) - s * k * 0.6, 2.2 + v, -s * (0.6 + v) + c * k * 0.6, 1.5, 0.03, BRASS, 9, 0.4);
    }
    for (let i = 0; i < 7; i++) g.parts.spawn(x, e.y + 0.72, z, (dice(e.seed, i) - 0.5) * 0.35, 0.3 + 0.11 * i, (dice(e.seed, i + 9) - 0.5) * 0.35, 0.8 + 0.1 * i, 0.045, SMOKE, -0.3, 0);
  }
  if (step !== 1) g.sfx.breech(vol, step);
}

/** Der Rauch seiner Zigarre: ein dünner Faden, ab und zu bläst er eine Wolke aus. */
function smoke(g: Game, e: Enemy, dt: number): void {
  const f = figureOf(e);
  f.puff -= dt;
  if (f.puff > 0 || Math.hypot(e.x - g.x, e.z - g.z) > 14) return;
  const k = Math.floor((g.time + e.seed) * 0.5) % 4 === 0;
  f.puff = k ? 0.09 : 0.24;
  const c = Math.cos(f.yaw),
    s = Math.sin(f.yaw);
  const n = dice(e.seed, Math.floor(g.time * 20));
  g.parts.spawn(e.x + c * 0.17 - s * 0.05, e.y + 0.87, e.z + s * 0.17 + c * 0.05, c * (k ? 0.35 : 0.05) + (n - 0.5) * 0.12, 0.16 + 0.1 * n, s * (k ? 0.35 : 0.05) + (0.5 - n) * 0.12, k ? 0.7 : 0.55, k ? 0.024 : 0.015, SMOKE, -0.15, 0);
}

/** Die Weste des Söldners bricht (oder er fällt): Splitter, und der Hut fliegt ihm vom Kopf. */
export function doff(g: Game, e: Enemy): Body {
  const f = figureOf(e);
  f.bare = true;
  const vol = g.volAt(e.x, e.z);
  if (e.hp > 0) {
    // der Schlag haut ihn herum
    f.hurtT = HURT.sd * 1.6;
    g.sfx.plate(vol);
    for (let i = 0; i < 14; i++) {
      const a = i * 2.4 + e.seed,
        v = 1 + 1.6 * dice(e.seed, i + 20);
      g.parts.spawn(e.x, e.y + 0.62, e.z, Math.cos(a) * v, 1.2 + 1.8 * dice(e.seed, i + 40), Math.sin(a) * v, 0.9, i % 3 ? 0.045 : 0.07, i % 4 ? SHARD : BRASS, 8, 0.3);
    }
  }
  // er fliegt schräg nach hinten weg, damit man ihn hinter dem Mann noch sieht
  const k = dice(e.seed, 31) - 0.5;
  const a = Math.atan2(e.z - g.z, e.x - g.x) + Math.sign(k) * (0.85 + Math.abs(k) * 0.9);
  return { who: SOELDNER, x: e.x, y: e.y, z: e.z, vx: Math.cos(a) * 1.3, vz: Math.sin(a) * 1.3, yaw: a + Math.PI, move: 'hut', t: 0, seed: e.seed, down: false };
}

/** Dem Ghul reißt es den linken Arm ab: er wirbelt davon, aus der Schulter spritzt es – und er kommt weiter. */
function maim(g: Game, e: Enemy): Body {
  const f = figureOf(e);
  const c = Math.cos(f.yaw),
    s = Math.sin(f.yaw);
  // (seine Linke liegt, wenn er nach yaw blickt, bei (s, -c))
  const x = e.x + s * 0.16,
    z = e.z - c * 0.16;
  for (let i = 0; i < 12; i++) {
    const a = i * 2.4 + e.seed,
      v = 0.5 + 1.1 * dice(e.seed, i + 20);
    g.parts.spawn(x, e.y + 0.66, z, s * 1.1 + Math.cos(a) * v, 1 + 1.7 * dice(e.seed, i + 40), -c * 1.1 + Math.sin(a) * v, 0.8, i % 3 ? 0.04 : 0.065, i % 4 ? GORE : MARROW, 8, 0.3);
  }
  g.sfx.play(rip(g.volAt(e.x, e.z)));
  // er fliegt vom Spieler weg und zu der Seite, an der er saß
  const off = Math.atan2(e.z - g.z, e.x - g.x);
  const way = off + (Math.cos(off - f.yaw) > 0 ? -1 : 1) * (0.8 + 0.5 * dice(e.seed, 31));
  return { who: GHUL, x, y: e.y, z, vx: Math.cos(way) * 1.4, vz: Math.sin(way) * 1.4, yaw: way + Math.PI, move: 'hut', t: 0, seed: e.seed, down: false, end: ARM_LIE };
}

/** Dem Koloss springt ein Fassreifen: er schnellt davon, der Bauch klafft auf – und die Kinnbinde reißt gleich mit. */
function spring(g: Game, e: Enemy): Body {
  const f = figureOf(e);
  const c = Math.cos(f.yaw),
    s = Math.sin(f.yaw);
  f.hurtT = HURT.ko * 1.8;
  for (let i = 0; i < 18; i++) {
    const a = i * 2.4 + e.seed,
      v = 0.7 + 1.5 * dice(e.seed, i + 20);
    g.parts.spawn(e.x + c * 0.3, e.y + 0.72, e.z + s * 0.3, c * 0.9 + Math.cos(a) * v, 1 + 1.8 * dice(e.seed, i + 40), s * 0.9 + Math.sin(a) * v, 0.9, i % 3 ? 0.045 : 0.07, i % 3 === 0 ? SHARD : i % 3 === 1 ? GORE : MARROW, 8, 0.3);
  }
  g.sfx.play(twang(g.volAt(e.x, e.z)));
  // schräg nach hinten weg, damit er nicht dem Spieler vor das Gesicht fliegt
  const k = dice(e.seed, 31) - 0.5;
  const way = Math.atan2(e.z - g.z, e.x - g.x) + Math.sign(k) * (0.9 + Math.abs(k) * 0.8);
  return { who: KOLOSS, x: e.x, y: e.y, z: e.z, vx: Math.cos(way) * 1.5, vz: Math.sin(way) * 1.5, yaw: way + Math.PI, move: 'hut', t: 0, seed: e.seed, down: false, end: HOOP_LIE };
}

/** Dem Speier bricht der linke Flügel ab: er trudelt davon, und der andere muss für beide schlagen. */
function lop(g: Game, e: Enemy): Body {
  const f = figureOf(e);
  const c = Math.cos(f.yaw),
    s = Math.sin(f.yaw);
  f.hurtT = HURT.sp * 1.6;
  const x = e.x + s * 0.1,
    z = e.z - c * 0.1;
  for (let i = 0; i < 16; i++) {
    const a = i * 2.4 + e.seed,
      v = 0.5 + 1.3 * dice(e.seed, i + 20);
    g.parts.spawn(x, e.y + 0.78, z, s * 0.9 + Math.cos(a) * v, 0.9 + 1.7 * dice(e.seed, i + 40), -c * 0.9 + Math.sin(a) * v, 0.9, i % 3 ? 0.045 : 0.07, i % 4 ? STONE : GALL, 8, 0.3);
  }
  g.sfx.play(crack(g.volAt(e.x, e.z)));
  // vom Spieler weg und zu der Seite, an der er saß
  const off = Math.atan2(e.z - g.z, e.x - g.x);
  const way = off + (Math.cos(off - f.yaw) > 0 ? -1 : 1) * (0.8 + 0.5 * dice(e.seed, 31));
  return { who: SPEIER, x, y: e.y, z, vx: Math.cos(way) * 1.2, vz: Math.sin(way) * 1.2, yaw: way + Math.PI, move: 'hut', t: 0, seed: e.seed, down: false, end: WING_LIE };
}

/** Das Irrlicht zieht Funken hinter sich her; ist es nah genug, reißt es den Rachen auf, und die Zähne klappern. */
function lure(g: Game, e: Enemy, dt: number): void {
  const f = figureOf(e);
  const far = Math.hypot(e.x - g.x, e.z - g.z);
  const wide = e.state !== S_CHASE || e.daze > 0 || g.dead || Math.abs(e.y - g.y) > 1.2 ? 0 : GAPE.filter((d) => far < d).length;
  // (die Uhr beginnt mit jeder Partie von vorn)
  if (wide && (!f.cue || f.cue > GAPE.length) && Math.abs(g.time - chattered) > CHATTER_GAP) {
    chattered = g.time;
    g.sfx.play(chatter(g.volAt(e.x, e.z)));
  }
  f.cue = wide;
  f.puff -= dt;
  if (f.puff > 0 || far > 12 || f.pace < 0.5) return;
  f.puff = 0.24 + 0.2 * dice(e.seed, Math.floor(g.time * 9));
  const n = dice(e.seed, Math.floor(g.time * 20)) - 0.5;
  g.parts.spawn(e.x - Math.cos(f.yaw) * 0.12, e.y + 1.1, e.z - Math.sin(f.yaw) * 0.12, n * 0.4, 0.3 + 0.5 * Math.abs(n), -n * 0.4, 0.5, 0.022, WISP, -0.5, 0);
}

/** Wo dem Blähling der Spund sitzt: so weit zu seiner Linken, so hoch, so weit nach vorn */
const BUNG = [0.32, 0.74, 0.12] as const;

/** Dem Blähling fliegt der Spund aus der Seite: aus dem Loch schießt die Glut, und es drückt ihn herum. */
function pop(g: Game, e: Enemy): Body {
  const f = figureOf(e);
  const c = Math.cos(f.yaw),
    s = Math.sin(f.yaw);
  f.hurtT = HURT.bl * 1.5;
  const x = e.x + s * BUNG[0] + c * BUNG[2],
    z = e.z - c * BUNG[0] + s * BUNG[2];
  for (let i = 0; i < 16; i++) {
    const a = i * 2.4 + e.seed,
      v = 0.3 + 0.7 * dice(e.seed, i + 20);
    g.parts.spawn(x, e.y + BUNG[1], z, s * 1.7 + Math.cos(a) * v, 1.3 + 1.6 * dice(e.seed, i + 40), -c * 1.7 + Math.sin(a) * v, 0.75, i % 3 ? 0.035 : 0.055, i % 4 ? EMBER : SMOKE, 7, 0.3);
  }
  g.sfx.play(uncork(g.volAt(e.x, e.z)));
  // er schießt zu der Seite hinaus, an der er saß – aber nicht dem Spieler ins Gesicht
  const off = Math.atan2(e.z - g.z, e.x - g.x);
  const way = off + (Math.cos(off - f.yaw) > 0 ? -1 : 1) * (1 + 0.5 * dice(e.seed, 31));
  return { who: BLAEHLING, x, y: e.y, z, vx: Math.cos(way) * 1.8, vz: Math.sin(way) * 1.8, yaw: way + Math.PI, move: 'hut', t: 0, seed: e.seed, down: false, end: BUNG_LIE };
}

/** Dem Häscher springt der Maulkorb ab: jetzt sieht man, was darunter war. */
function unbox(g: Game, e: Enemy): Body {
  const f = figureOf(e);
  f.bare = true;
  f.hurtT = HURT.ha * 1.6;
  const x = e.x + Math.cos(f.yaw) * 0.4,
    z = e.z + Math.sin(f.yaw) * 0.4;
  for (let i = 0; i < 14; i++) {
    const a = i * 2.4 + e.seed,
      v = 0.5 + 1.3 * dice(e.seed, i + 20);
    g.parts.spawn(x, e.y + 0.55, z, Math.cos(a) * v, 0.9 + 1.7 * dice(e.seed, i + 40), Math.sin(a) * v, 0.8, i % 3 ? 0.04 : 0.06, i % 3 === 0 ? RUST : i % 3 === 1 ? GORE : EMBER, 8, 0.3);
  }
  g.sfx.play(clang(g.volAt(e.x, e.z)));
  // zur Seite weg, nicht dem Spieler ins Gesicht
  const k = dice(e.seed, 31) - 0.5;
  const way = Math.atan2(e.z - g.z, e.x - g.x) + Math.sign(k) * (0.9 + Math.abs(k) * 0.8);
  return { who: HAESCHER, x: e.x, y: e.y, z: e.z, vx: Math.cos(way) * 1.5, vz: Math.sin(way) * 1.5, yaw: way + Math.PI, move: 'hut', t: 0, seed: e.seed, down: false, end: CAGE_LIE };
}

/** Dem Feuerteufel bricht der Pfahl über der Schulter ab: das brennende Ende wirbelt davon. */
function shear(g: Game, e: Enemy): Body {
  const f = figureOf(e);
  const c = Math.cos(f.yaw),
    s = Math.sin(f.yaw);
  f.hurtT = HURT.ft * 1.6;
  // (seine rechte Schulter: dort steht der Pfahl heraus)
  const x = e.x - s * 0.14 - c * 0.08,
    z = e.z + c * 0.14 - s * 0.08;
  for (let i = 0; i < 16; i++) {
    const a = i * 2.4 + e.seed,
      v = 0.5 + 1.3 * dice(e.seed, i + 20);
    g.parts.spawn(x, e.y + 1, z, Math.cos(a) * v, 0.9 + 1.8 * dice(e.seed, i + 40), Math.sin(a) * v, 0.8, i % 3 ? 0.035 : 0.06, i % 3 === 0 ? COAL : i % 3 === 1 ? LOAM : EMBER, 7, 0.3);
  }
  g.sfx.play(splinter(g.volAt(e.x, e.z)));
  // zur Seite und nach hinten weg, nicht dem Spieler ins Gesicht
  const k = dice(e.seed, 31) - 0.5;
  const way = Math.atan2(e.z - g.z, e.x - g.x) + Math.sign(k) * (0.9 + Math.abs(k) * 0.8);
  return { who: FEUERTEUFEL, x: e.x, y: e.y, z: e.z, vx: Math.cos(way) * 1.4, vz: Math.sin(way) * 1.4, yaw: way + Math.PI, move: 'hut', t: 0, seed: e.seed, down: false, end: BRAND_LIE };
}

/** ... und dort faucht es seitdem heraus: Funken und Dampf */
function leak(g: Game, e: Enemy, dt: number): void {
  const f = figureOf(e);
  f.puff -= dt;
  if (f.puff > 0 || Math.hypot(e.x - g.x, e.z - g.z) > 14) return;
  f.puff = e.state === S_WINDUP ? 0.05 : 0.11;
  const c = Math.cos(f.yaw),
    s = Math.sin(f.yaw);
  const n = dice(e.seed, Math.floor(g.time * 20)),
    m = dice(e.seed, Math.floor(g.time * 20) + 500);
  const x = e.x + s * (BUNG[0] + 0.1) + c * BUNG[2],
    z = e.z - c * (BUNG[0] + 0.1) + s * BUNG[2];
  if (n < 0.6) g.parts.spawn(x, e.y + BUNG[1] + 0.06, z, s * (0.8 + n) + (m - 0.5) * 0.4, 0.9 + 0.7 * m, -c * (0.8 + n) + (n - 0.3) * 0.4, 0.45, 0.022, EMBER, 2.4, 0);
  else g.parts.spawn(x, e.y + BUNG[1] + 0.1, z, s * 0.5 + (m - 0.5) * 0.2, 0.7 + 0.4 * m, -c * 0.5, 0.7, 0.04, SMOKE, -0.3, 0);
}

/** Der Brecher zieht den Vorderschaft zurück: die leere Patrone springt im Bogen nach rechts heraus. */
function pump(g: Game, e: Enemy): void {
  const f = figureOf(e);
  const c = Math.cos(f.yaw),
    s = Math.sin(f.yaw);
  const k = dice(e.seed, ++f.shots);
  const x = e.x + c * 0.2 - s * 0.16,
    z = e.z + s * 0.2 + c * 0.16;
  g.parts.spawn(x, e.y + 0.74, z, -s * (1.2 + k) - c * 0.3, 2 + k, c * (1.2 + k) - s * 0.3, 1.5, 0.05, CASE, 9, 0.35);
  for (let i = 0; i < 3; i++) g.parts.spawn(x, e.y + 0.76, z, (dice(e.seed, i) - 0.5) * 0.3 - s * 0.2, 0.3 + 0.12 * i, (dice(e.seed, i + 9) - 0.5) * 0.3 + c * 0.2, 0.6 + 0.1 * i, 0.036, SMOKE, -0.3, 0);
  g.sfx.rack(g.volAt(e.x, e.z));
}

/** Der Gardist lädt nach: 0 beide Magazine fallen, 1 er rammt die Waffen auf die neuen. */
function swap(g: Game, e: Enemy, step: number): void {
  const vol = g.volAt(e.x, e.z);
  if (step === 0) {
    const f = figureOf(e);
    const c = Math.cos(f.yaw),
      s = Math.sin(f.yaw);
    for (const k of [-0.15, 0.15]) for (let i = 0; i < 2; i++) g.parts.spawn(e.x + c * 0.14 - s * k, e.y + 0.4 - i * 0.05, e.z + s * 0.14 + c * k, -s * k * 2, 0.3, c * k * 2, 1.4, 0.05, i ? MAG : SHARD, 9, 0.25);
  }
  g.sfx.breech(vol * 0.8, step ? 3 : 0);
}

/** Ein ahnungsloser Posten geht um seinen Platz Streife: ein paar Schritte, stehen, umsehen, weiter. */
export function stroll(g: Game, e: Enemy, dt: number): void {
  const f = figureOf(e);
  const A = g.arena;
  if (f.wait > 0) {
    f.wait -= dt;
    if (f.wait > 0) return;
    f.turns++;
    // jedes zweite Mal zurück an seinen Platz, sonst irgendwohin, wo der Boden eben und der Weg frei ist
    const a = dice(e.seed, f.turns) * 6.283,
      r = f.turns % 2 ? 1.1 + 1.3 * dice(e.seed, f.turns + 40) : 0;
    const x = f.hx + Math.cos(a) * r,
      z = f.hz + Math.sin(a) * r;
    const free = !A.collides(x, z, e.def.radius + 0.15) && A.losWalk(e.x, e.z, x, z) && Math.abs(A.groundAt(x, z) - e.y) < 0.05 && Math.abs(A.groundAt((x + e.x) / 2, (z + e.z) / 2) - e.y) < 0.05;
    f.tx = free ? x : e.x;
    f.tz = free ? z : e.z;
  }
  const dx = f.tx - e.x,
    dz = f.tz - e.z;
  const d = Math.hypot(dx, dz);
  // (erst wenden, dann losgehen)
  const turned = d < 0.05 || Math.abs(angDiff(Math.atan2(dz, dx), f.yaw)) < 0.7;
  const way = turned ? (e.type === 'heavy' ? 0.55 : e.type === 'merc' ? 0.6 : 0.72) * dt : 0;
  if (d <= Math.max(way, 0.05) || (way > 0 && A.moveStep(e, (dx / d) * way, (dz / d) * way, e.def.radius))) f.wait = 2.2 + 3.4 * dice(e.seed, f.turns + 80);
}

/** Ein Schuss des Schützen (oder des Gardisten, mal rechts, mal links): die Hülse springt aus der Waffe; nach dem letzten kräuselt sich Rauch. */
export function fired(g: Game, e: Enemy): void {
  const f = figureOf(e);
  f.shots++;
  const c = Math.cos(e.aim),
    s = Math.sin(e.aim);
  const k = dice(e.seed, f.shots),
    w = e.type === 'trooper' && f.shots & 1 ? -1 : 1;
  g.parts.spawn(e.x + c * 0.16 - s * 0.12 * w, e.y + 0.72, e.z + s * 0.16 + c * 0.12 * w, -s * (1.1 + k) * w - c * 0.4, 1.7 + k, c * (1.1 + k) * w - s * 0.4, 1.3, 0.034, BRASS, 9, 0.35);
  if (e.volley === 0) for (let i = 0; i < 4; i++) g.parts.spawn(e.x + c * 0.44, e.y + 0.74, e.z + s * 0.44, (dice(e.seed, i) - 0.5) * 0.2, 0.25 + 0.12 * i, (dice(e.seed, i + 9) - 0.5) * 0.2, 0.5 + 0.12 * i, 0.034, SMOKE, -0.3, 0);
}

/** So hoch trägt den Häscher sein Satz gerade (state: der Zustand, der zählt – ist er eben gefallen, der davor) */
export const arc = (e: Enemy, state = e.state): number => (state === S_LEAP && e.leapD > 0 ? Math.sin(clamp(1 - e.leapT / e.leapD, 0, 1) * Math.PI) * (e.type !== 'familiar' ? 0.34 : e.actN === JOB_STAB ? 0.2 : 0.55) : 0);

/** Er fällt. Wie, hängt davon ab, was ihn traf und von wo. */
export function fall(g: Game, e: Enemy, torn = false): Body {
  const f = figureOf(e);
  // Richtung des Schlags: der Rückstoß – eine Explosion hat keinen, die drückt vom Spieler weg
  let kx = e.kx,
    kz = e.kz;
  if (e.blown || Math.hypot(kx, kz) < 0.2) {
    kx = e.x - g.x;
    kz = e.z - g.z;
  }
  const kl = Math.hypot(kx, kz) || 1;
  kx /= kl;
  kz /= kl;
  const c = Math.cos(f.yaw),
    s = Math.sin(f.yaw);
  const ahead = kx * c + kz * s;
  const r = dice(e.seed, 5);
  let move: MoveName,
    yaw = f.yaw,
    push = 2.2,
    low = false;
  const back = Math.atan2(-kz, -kx);
  const who = CAST[e.type]!;
  if (torn) {
    // die Brust klaffte: was herauswollte, zerreißt sie
    move = 'todM';
    push = 0.5;
  } else if (e.type === 'bat') return plunge(g, e, kx, kz, ahead);
  else if (e.type === 'lord') return perish(g, e, r);
  else if (e.blown && f.was !== S_DOWN) {
    move = 'todX';
    yaw = back;
    push = e.type === 'heavy' || e.type === 'brute' ? 3 : e.type === 'merc' || e.type === 'maw' ? 4.4 : e.type === 'spitter' ? 2.4 : e.type === 'bloater' ? 2 : e.type === 'skull' ? 2.6 : e.type === 'leaper' ? 4.4 : e.type === 'pyro' || e.type === 'revenant' || e.type === 'rattler' ? 2.4 : e.type === 'flayer' || e.type === 'ringer' || e.type === 'banshee' ? 1.2 : e.type === 'basilisk' ? 0.8 : e.type === 'alb' || e.type === 'wraith' || e.type === 'marauder' ? 1.6 : e.type === 'toad' ? 1 : e.type === 'familiar' ? 2.6 : 5.2;
    // (der Maulkorb fliegt für sich)
    if (e.type === 'leaper' && !f.bare) g.gang.bodies.push(unbox(g, e));
  } else if (e.type === 'marauder' || e.type === 'familiar') {
    ({ move, yaw, push } = buckle(g, e, f, ahead, r, back));
  } else if (e.type === 'rattler') {
    ({ move, yaw, push } = crumple(g, e, f, ahead, r, back));
  } else if (e.type === 'spitter') {
    // mitten im Ausholen steht ihm die Galle bis zum Hals, und dort platzt er; sonst kippt er vom Sims – oder ist einfach wieder aus Stein
    move = f.was === S_WINDUP ? 'todM' : ahead < -0.35 && e.burn <= 0 && r < 0.5 ? 'todR' : 'todK';
    if (move === 'todR') yaw = back;
    push = move === 'todR' ? 1.2 : 0.4;
  } else if (e.type === 'bloater') {
    // zündet er selbst (oder erwischt man ihn dabei), bleiben nur die Sandalen; sonst setzt es ihn auf den Hosenboden – oder die Beine stehen noch da
    move = f.was === S_WINDUP ? 'todM' : ahead < -0.35 && e.burn <= 0 && r < 0.5 ? 'todR' : 'todK';
    if (move === 'todR') yaw = back;
    push = move === 'todR' ? 1.6 : 0.3;
  } else if (e.type === 'skull') {
    // hat es zugebissen (oder erwischt man es im letzten Augenblick), zerspringt es; sonst spaltet es der Schuss, es rollt aus – oder landet
    // einfach wieder aufrecht, wie man es einmal hingestellt hat
    const close = Math.hypot(e.x - g.x, e.z - g.z) < 0.9;
    move = close ? 'todX' : e.burn > 0 ? 'todK' : ahead < -0.35 && r < 0.36 ? 'todR' : r < 0.74 ? 'todK' : 'todD';
    if (move === 'todR' || move === 'todX') yaw = back;
    push = move === 'todK' ? 0.7 : 1.5;
  } else if (e.type === 'leaper') {
    // im Satz erwischt, krümmt er sich und schlägt mit der Seite auf; im Lauf überschlägt er sich; sonst reißt es ihn herum – oder er
    // knickt vorn ein und heult noch einmal auf
    const running = f.gait !== '' && f.pace > 1.8 && f.was === S_CHASE,
      leaping = f.was === S_LEAP;
    if (leaping) move = 'todM';
    else if (e.burn > 0) move = r < 0.6 ? 'todK' : 'todR';
    else if (ahead > 0.35) move = running ? 'todS' : 'todK';
    else if (running) move = r < 0.45 ? 'todS' : r < 0.8 ? 'todR' : 'todK';
    else move = r < 0.5 ? 'todK' : 'todR';
    if (move === 'todR') yaw = back;
    if (leaping || move === 'todS') {
      // (auch er rutscht dem Spieler nicht vor die Füße)
      kx = c;
      kz = s;
      push = clamp((Math.hypot(g.x - e.x, g.z - e.z) - (leaping ? 1.3 : 2)) * 1.5, 0.2, leaping ? 3.4 : 2.2);
    } else push = move === 'todK' ? 0.4 : 2;
    g.sfx.play(yelp(g.volAt(e.x, e.z)));
  } else if (e.type === 'imp') {
    // gespalten wie ein Scheit, im Schwung davongekugelt – oder er bohrt sich zurück in die Erde
    const running = f.gait === 'rennen' && f.pace > 1.6 && f.was === S_CHASE;
    if (e.burn > 0 || ahead > 0.35) move = r < 0.7 ? 'todS' : 'todR';
    else move = r < 0.4 ? 'todR' : r < (running ? 0.6 : 0.8) ? 'todK' : 'todS';
    if (move === 'todS') {
      // (auch er rollt dem Spieler nicht vor die Füße)
      kx = c;
      kz = s;
      push = clamp((Math.hypot(g.x - e.x, g.z - e.z) - 1.9) * 1.4, 0.1, running ? 2.6 : 1);
    } else push = move === 'todK' ? 0.2 : 1.1;
    if (move === 'todR') g.sfx.play(cleave(g.volAt(e.x, e.z)));
  } else if (e.type === 'pyro') {
    // mit dem Feuerball über dem Kopf erwischt, fällt er ihm ins Gesicht; im Lauf schlägt er lang hin; sonst fährt der Pfahl in den Boden, und er
    // hängt wieder daran – oder er geht einfach aus
    const running = f.gait === 'rennen' && f.pace > 1.4 && f.was === S_CHASE;
    if (f.was === S_WINDUP) {
      move = 'todM';
      // (hielt er den Ball hinter der Hüfte, fehlt das erste Bild: da stemmt er ihn noch über den Kopf)
      low = (f.blows & 1) === 1;
    } else if (ahead > 0.35) move = r < 0.6 ? 'todS' : 'todK';
    else if (running) move = r < 0.4 ? 'todS' : r < 0.75 ? 'todR' : 'todK';
    else move = r < 0.5 ? 'todR' : 'todK';
    if (move === 'todR') yaw = back;
    if (move === 'todS') {
      // (auch er rutscht dem Spieler nicht vor die Füße)
      kx = c;
      kz = s;
      push = clamp((Math.hypot(g.x - e.x, g.z - e.z) - 1.8) * 1.3, 0, running ? 2.2 : 0.8);
    } else push = move === 'todR' ? 1.4 : 0.3;
    if (move === 'todM') g.sfx.play(engulf(g.volAt(e.x, e.z)));
  } else if (e.type === 'heavy') {
    // ein Koloss: er geht in die Knie – oder taumelt rückwärts und schlägt der Länge nach hin
    move = ahead < -0.35 && e.burn <= 0 && r < 0.5 ? 'todR' : 'todK';
    if (move === 'todR') yaw = back;
    push = 0.5;
  } else if (e.type === 'brute') {
    // im Ausholen erwischt, kommt der Stein auf ihn selbst herunter; sonst kippt er nach hinten um – oder kniet sich neben ihn
    move = f.was === S_WINDUP && !(f.blows & 1) ? 'todM' : ahead < -0.35 && e.burn <= 0 && r < 0.55 ? 'todR' : 'todK';
    if (move === 'todR') yaw = back;
    push = move === 'todR' ? 0.8 : 0.3;
  } else if (e.type === 'flayer') {
    // im Schwung erwischt, wickelt ihn die eigene Kette ein; hat er sie in beiden Händen (oder sitzt er schon), sackt er zusammen; sonst schlägt er
    // rücklings hin, kniet sich hinter sein Beil – oder platzt, auch ohne Explosion
    const sat = f.rump >= 0;
    if (f.was === S_WINDUP && e.act === 1) move = 'todM';
    else if (sat || f.chain === HAUL.caught || f.chain === HAUL.back) {
      move = 'todS';
      low = sat;
    } else if (e.burn > 0) move = 'todK';
    else move = r > 0.8 ? 'todX' : ahead < -0.35 && r < 0.45 ? 'todR' : 'todK';
    if (move === 'todR') yaw = back;
    push = move === 'todR' ? 0.9 : 0.3;
    if (move === 'todX') g.sfx.play(spatter(g.volAt(e.x, e.z)));
  } else if (e.type === 'ringer') {
    // mitten im Läuten erwischt, hält sie keiner mehr: sie kommt auf ihm herunter – oder zerspringt ihm auf dem Kopf. Sonst setzt er sich unter sein
    // Dach und nickt ein, die Last reißt ihn herum, oder er kniet nieder, und alles stürzt über ihm zusammen
    if (f.was === S_WINDUP || (f.was === S_RECOVER && r < 0.7)) move = f.bare ? 'todD' : 'todM';
    else if (e.burn > 0) move = 'todK';
    else if (ahead > 0.35) move = r < 0.62 ? 'todK' : 'todR';
    else move = r < 0.42 ? 'todS' : r < 0.7 ? 'todR' : 'todK';
    if (move === 'todS') yaw = back;
    push = move === 'todR' ? 0.9 : 0.25;
    if (move === 'todD') g.sfx.play(shatter(g.volAt(e.x, e.z)));
    else if (!f.bare && move !== 'todS') g.sfx.play(caw(g.volAt(e.x, e.z)));
  } else if (e.type === 'banshee') {
    // mitten im Luftholen erwischt, zieht es sie selbst in ihren Mund. Sonst zerfließt sie, sinkt auf den Rücken wie in ihr Grab, kniet nieder,
    // bis das Haar sie zudeckt, oder dreht sich in ihr Totenhemd ein
    if (f.was === S_WINDUP) move = 'todM';
    else if (e.burn > 0) move = 'todK';
    else if (ahead > 0.35) move = r < 0.55 ? 'todK' : r < 0.8 ? 'todD' : 'todS';
    else move = r < 0.34 ? 'todS' : r < 0.6 ? 'todR' : r < 0.82 ? 'todD' : 'todK';
    // (schräg zu ihm: mit den Füßen voran sähe sie im Liegen aus wie eine kleine Puppe, die steht)
    if (move === 'todR') yaw = back + (dice(e.seed, 8) < 0.5 ? 0.95 : -0.95);
    push = move === 'todR' || move === 'todD' ? 0.9 : move === 'todK' ? 0.4 : 0;
    g.sfx.play((move === 'todM' ? implode : lament)(g.volAt(e.x, e.z)));
  } else if (e.type === 'basilisk') {
    // mitten im Starren gefällt, trifft ihn sein eigener Blick. Im Gleiten schlägt er lang hin; sonst fällt er hintenüber, verknotet sich in den
    // eigenen Windungen – oder der Kopf ist ab, und der Leib hat es noch nicht gemerkt
    const gliding = f.gait !== '' && f.gait !== 'wirbel' && f.pace > 0.5 && f.was === S_CHASE;
    if (f.was === S_WINDUP) move = 'todM';
    else if (e.burn > 0) move = 'todD';
    else if (gliding) move = r < 0.56 ? 'todS' : r < 0.78 ? 'todK' : 'todD';
    else move = ahead < -0.35 && r < 0.4 ? 'todR' : r < 0.7 ? 'todK' : 'todD';
    if (move === 'todR') yaw = back + (dice(e.seed, 8) < 0.5 ? 0.5 : -0.5);
    if (move === 'todM') yaw = Math.atan2(g.z - e.z, g.x - e.x);
    if (move === 'todS') {
      // (dem Spieler rutscht er dabei nicht vor die Füße)
      kx = c;
      kz = s;
      push = clamp((Math.hypot(g.x - e.x, g.z - e.z) - 2) * 1.3, 0, 1.5);
    } else push = move === 'todR' ? 0.5 : 0;
    g.sfx.play((move === 'todM' ? petrify : lastHiss)(g.volAt(e.x, e.z)));
  } else if (e.type === 'alb') {
    // im Ausholen erwischt, klingelt der Wecker, und er vergeht wie ein Traum: zuletzt bleibt sein Grinsen in der Luft stehen. Im Schleichen tritt er
    // sich auf den Saum und fällt in seinen eigenen Mantel; sonst liegt er auf den Sternen, deckt sich zu – oder in dem Mantel steckt auf einmal keiner mehr
    const sneaking = (e.veil > 0.2 || f.gait === 'gehen' || f.gait === 'seit' || f.gait === 'flucht') && f.was === S_CHASE;
    if (f.was === S_WINDUP) move = 'todM';
    else if (e.burn > 0) move = 'todD';
    else if (f.gait === 'wirbel' && f.was === S_CHASE) move = 'todD';
    else if (sneaking) move = r < 0.6 ? 'todS' : r < 0.8 ? 'todD' : 'todK';
    else if (ahead > 0.35) move = r < 0.5 ? 'todK' : r < 0.8 ? 'todS' : 'todD';
    else move = r < 0.36 ? 'todR' : r < 0.64 ? 'todK' : r < 0.84 ? 'todD' : 'todS';
    if (move === 'todR') yaw = back + (dice(e.seed, 8) < 0.5 ? 0.6 : -0.6);
    // (den Rücken deckt er sich nicht zu: der Mond auf der Decke liegt auf seiner Vorderseite)
    if (move === 'todK' || move === 'todM') yaw = Math.atan2(g.z - e.z, g.x - e.x);
    push = move === 'todR' ? 0.8 : move === 'todD' ? 0.5 : 0;
    const vol = g.volAt(e.x, e.z);
    if (move === 'todM' || move === 'todD') g.sfx.play(alarm(vol, move === 'todM' ? 1.05 : 0.85));
    if (move !== 'todM') g.sfx.play((move === 'todS' ? plummet : move === 'todK' ? yawn : slump)(vol));
  } else if (e.type === 'wraith') {
    // hat er eben die Maske abgenommen, sind es die Fäden. Im Walzer dreht er sich zu Ende, bis nichts mehr von ihm da ist; sonst fliegt ihm die Maske
    // davon, er verbeugt sich – oder er nimmt sie ab, und darunter ist noch eine
    if (f.was === S_WINDUP) move = 'todM';
    else if (e.burn > 0 || f.was === S_SPAWN || f.was === S_FADE) move = 'todD';
    else if (f.gait === 'gehen') move = r < 0.34 ? 'todD' : r < 0.58 ? 'todS' : r < 0.8 ? 'todK' : 'todR';
    else move = r < 0.36 ? 'todR' : r < 0.66 ? 'todS' : 'todK';
    // (wie er fällt, das spielt er dem Spieler vor: also dreht er sich zu ihm)
    yaw = Math.atan2(g.z - e.z, g.x - e.x);
    push = move === 'todR' ? 0.5 : 0.15;
    if (move === 'todM') g.sfx.play(severed(g.volAt(e.x, e.z)));
  } else if (e.type === 'toad') {
    // im Hochholen erwischt, platzt ihr der Kehlsack – oder, wenn sie den Rücken zeigt, der. Im Satz schlägt sie mit dem Bauch auf; sonst wirft es sie
    // auf den Rücken, ihr geht die Luft aus, oder die Brut hält den Augenblick für gekommen
    const hopping = f.gait === 'rennen' && f.was === S_CHASE && f.ph - Math.floor(f.ph) > 0.45;
    if (f.was === S_WINDUP) move = f.chain === SPITS.brood ? 'todD' : 'todM';
    else if (e.burn > 0) move = 'todK';
    else if (hopping) move = 'todS';
    else if (ahead > 0.35) move = r < 0.55 ? 'todD' : 'todK';
    else move = r < 0.42 ? 'todR' : r < 0.72 ? 'todK' : 'todD';
    if (move === 'todR') yaw = back + (dice(e.seed, 8) < 0.5 ? 0.6 : -0.6);
    if (move === 'todS') {
      // (dem Spieler rutscht sie dabei nicht vor die Füße)
      kx = c;
      kz = s;
      push = clamp((Math.hypot(g.x - e.x, g.z - e.z) - 2) * 1.3, 0, 1.6);
    } else push = move === 'todR' ? 1 : 0.2;
    const vol = g.volAt(e.x, e.z);
    if (move === 'todM') g.sfx.play(burstSac(vol));
    else if (move === 'todK') g.sfx.play(deflate(vol));
  } else if (e.type === 'merc') {
    // er geht nicht gern: meist sackt er auf ein Knie und hält sich noch an der Flinte fest
    move = e.burn > 0 ? 'todK' : ahead > 0.35 ? (r < 0.6 ? 'todK' : 'todD') : r < 0.42 ? 'todK' : r < 0.78 ? 'todR' : 'todD';
    if (move === 'todR') yaw = back;
    push = move === 'todK' ? 0.4 : 1.9;
  } else if (e.type === 'trooper') {
    // Haltung bis zuletzt – wenn man ihn lässt
    move = e.burn > 0 ? 'todD' : ahead > 0.35 ? (r < 0.5 ? 'todD' : 'todK') : r < 0.45 ? 'todK' : r < 0.8 ? 'todR' : 'todD';
    if (move === 'todR') yaw = back;
    push = move === 'todK' ? 0.3 : 2;
  } else if (e.type === 'grunt') {
    // er merkt es immer zu spät: mitten im Lauf schlägt er lang hin – oder der Kopf ist ab, und die Beine laufen weiter
    const running = f.gait === 'rennen' && f.pace > 1.4 && f.was === S_CHASE;
    if (e.burn > 0) move = r < 0.6 ? 'todK' : 'todD';
    else if (ahead > 0.35) move = r < 0.65 ? 'todS' : r < 0.85 ? 'todK' : 'todD';
    else if (running) move = r < 0.24 ? 'todM' : r < 0.52 ? 'todS' : r < 0.8 ? 'todR' : 'todD';
    else move = r < 0.24 ? 'todM' : r < 0.56 ? 'todK' : r < 0.86 ? 'todR' : 'todD';
    if (move === 'todR') yaw = back;
    if (move === 'todS' || move === 'todM') {
      // (dem Spieler rutscht er dabei nicht vor die Füße: dort verdeckte er ihm den Boden)
      kx = c;
      kz = s;
      push = clamp((Math.hypot(g.x - e.x, g.z - e.z) - 1.7) * 1.3, 0, !running ? 0.6 : move === 'todS' ? 2.4 : 1.9);
    } else push = move === 'todK' ? 0.5 : 1.9;
  } else if (e.type === 'revenant') {
    // liegt er schon, fliegt sein Gebein auseinander. Sonst: im Lauf schlägt er lang hin, von hinten getroffen ebenso; er fällt in voller Rüstung
    // auf den Rücken – oder er kniet an seinem Schwert nieder und hält sich selbst die Totenwache
    const running = (f.gait === 'rennen' || f.gait === 'toben') && f.pace > 1.4 && f.was === S_CHASE;
    if (f.was === S_DOWN) move = 'todM';
    else if (e.burn > 0) move = r < 0.6 ? 'todK' : 'todD';
    else if (ahead > 0.35) move = r < 0.6 ? 'todS' : 'todK';
    else if (running) move = r < 0.34 ? 'todS' : r < 0.62 ? 'todR' : r < 0.84 ? 'todK' : 'todD';
    else move = r < 0.46 ? 'todK' : r < 0.8 ? 'todR' : 'todD';
    if (move === 'todR') yaw = back;
    if (move === 'todS') {
      // (auch er rutscht dem Spieler nicht vor die Füße)
      kx = c;
      kz = s;
      push = clamp((Math.hypot(g.x - e.x, g.z - e.z) - 2) * 1.3, 0, running ? 2.2 : 0.6);
    } else push = move === 'todM' ? 0 : move === 'todK' ? 0.3 : 1.6;
  } else if (e.type === 'thug') {
    // (sein Zustand ist schon „tot“ – es zählt, was er eben noch tat)
    const running = f.gait === 'rennen' && f.pace > 1.4 && f.was === S_CHASE;
    if (e.burn > 0) {
      move = 'todD';
      push = 0.8;
    } else if (ahead > 0.35 || (running && r < 0.5)) {
      // im vollen Lauf getroffen: er schlägt lang hin und rutscht dem Spieler noch entgegen
      move = 'todS';
      kx = c;
      kz = s;
      push = running ? 2.6 : 1.2;
    } else {
      // ... oder es reißt ihm die Beine nach vorn weg
      move = r < 0.78 ? 'todR' : 'todD';
      if (move === 'todR') yaw = back;
      push = 1.6;
    }
  } else if (e.burn > 0) {
    move = 'todK';
    push = 0.4;
  } else if (ahead > 0.35) {
    // in den Rücken geschossen: er stürzt nach vorn
    move = r < 0.75 ? 'todK' : 'todD';
    push = 1.2;
  } else if (ahead < -0.35) {
    move = r < 0.42 ? 'todR' : r < 0.74 ? 'todK' : 'todD';
    if (move === 'todR') yaw = back;
    push = move === 'todK' ? 0.6 : 2.4;
  } else move = r < 0.6 ? 'todD' : 'todR';
  let bx = e.x,
    bz = e.z;
  if (e.type === 'wraith') {
    if (e.blown) g.sfx.play(confetti(g.volAt(e.x, e.z)));
    // (er kommt durch Mauern: fällt er mitten in einer, fällt er davor heraus)
    const d = Math.hypot(g.x - bx, g.z - bz) || 1;
    for (let k = 0; k < 12 && k * 0.25 < d - 0.6 && g.arena.isSolid(bx, bz); k++) {
      bx += ((g.x - e.x) / d) * 0.25;
      bz += ((g.z - e.z) / d) * 0.25;
    }
  }
  return { who, face: e.type === 'wraith' || e.type === 'marauder' || e.type === 'familiar' ? f.turns : undefined, x: bx, y: e.y + ((e.type === 'leaper' || e.type === 'familiar') && move !== 'todX' ? arc(e, f.was) : 0), z: bz, vx: kx * push, vz: kz * push, yaw, move, t: low ? (e.type === 'flayer' ? 0.36 : 0.1) : 0, seed: e.seed, down: false, worn: f.bare && !e.def.human, end: e.type === 'skull' ? (move === 'todX' && !e.blown ? BITE_LIE : WISP_LIE) : e.type === 'marauder' ? SOLDIER_LIE : e.type === 'familiar' ? BOTTLED_LIE : e.type === 'rattler' ? BONES_LIE : e.type === 'grunt' || e.type === 'spitter' || e.type === 'bloater' || e.type === 'leaper' || e.type === 'pyro' || e.type === 'revenant' ? GHOUL_LIE : e.type === 'imp' ? (Math.hypot(e.x - g.x, e.z - g.z) < 1.8 ? UNDERFOOT : IMP_LIE) : e.type === 'ringer' ? ROOF_LIE : e.type === 'banshee' ? (move === 'todS' || move === 'todM' ? TEAR_LIE : GOWN_LIE) : e.type === 'basilisk' ? SNAKE_LIE : e.type === 'alb' ? (move === 'todM' || move === 'todS' ? GONE_LIE : DREAM_LIE) : e.type === 'wraith' ? COSTUME_LIE : e.type === 'toad' ? TOAD_LIE : undefined };
}

/** Der Fürst fällt. r = welcher Tod es wird (0..1) – alle spielt er dem Spieler vor: Das hat er sich verdient */
function perish(g: Game, e: Enemy, r: number): Body {
  const f = figureOf(e),
    vol = g.volAt(e.x, e.z);
  // gesprengt; mitten im Zauber: der Fluch geht nach innen los; sonst kippt er um, das Gesicht frisst ihn auf – oder sie holen ihn
  const move: MoveName = e.blown ? 'todX' : f.was === S_WINDUP || (f.was === S_RECOVER && e.t < 0.2) ? 'todM' : r < 0.36 ? 'todR' : r < 0.68 ? 'todK' : 'todD';
  for (let i = 0; i < 40; i++) {
    const a = i * 2.4 + e.seed,
      v = 0.8 + 2.6 * dice(e.seed, i + 20);
    g.parts.spawn(e.x + Math.cos(a) * 0.2, e.y + 0.7 + dice(e.seed, i), e.z + Math.sin(a) * 0.2, Math.cos(a) * v, 1 + 2.8 * dice(e.seed, i + 40), Math.sin(a) * v, 1.1, i % 3 ? 0.05 : 0.08, i % 5 === 0 ? MARROW : GORE, 8, 0.2);
  }
  g.sfx.play(move === 'todD' ? summoned(vol) : bellow(vol, move === 'todR' ? 1.2 : 0.5));
  if (move === 'todX') g.sfx.play(sundered(vol));
  return { who: FUERST, face: f.turns, x: e.x, y: e.y, z: e.z, vx: 0, vz: 0, yaw: Math.atan2(g.z - e.z, g.x - e.x), move, t: 0, seed: e.seed, down: false, worn: f.bare, end: LORD_LIE };
}

/** Die Blutschwinge fällt vom Himmel. kx, kz = Richtung des Schlags, ahead = kam er von hinten (> 0)? */
function plunge(g: Game, e: Enemy, kx: number, kz: number, ahead: number): Body {
  const f = figureOf(e);
  const gap = Math.hypot(e.x - g.x, e.z - g.z),
    r = dice(e.seed, 5);
  let yaw = f.yaw,
    push = 1.6,
    vy = 1.4;
  let move: MoveName;
  if (e.blown) {
    move = 'todX';
    yaw = Math.atan2(-kz, -kx);
    push = 2.6;
    vy = 2.4;
  } else if (f.bare) {
    // satt: der Beutel platzt
    move = 'todS';
    yaw = Math.atan2(g.z - e.z, g.x - e.x);
    push = 0.8;
    g.sfx.play(spill(g.volAt(e.x, e.z)));
    for (let i = 0; i < 26; i++) {
      const a = i * 2.4 + e.seed,
        v = 0.6 + 2.2 * dice(e.seed, i + 20);
      g.parts.spawn(e.x, e.y + 0.55, e.z, Math.cos(a) * v, 0.4 + 2.2 * dice(e.seed, i + 40), Math.sin(a) * v, 1.1, i % 3 ? 0.045 : 0.075, GORE, 8, 0);
    }
  } else if (f.was === S_LEAP) {
    // im Sturz abgefangen: sie schießt weiter, wohin sie wollte – aber nicht dem Spieler vor die Füße
    move = 'todM';
    kx = Math.cos(yaw);
    kz = Math.sin(yaw);
    push = clamp((gap - 1.5) * 1.7, 0.3, 4);
    vy = -1.5;
  } else if (e.burn > 0) move = 'todK';
  else if (ahead < -0.35 && r < 0.5) {
    move = 'todR';
    yaw = Math.atan2(-kz, -kx);
  } else {
    move = r < 0.7 ? 'todK' : 'todD';
    push = 0.8;
    // (stecken bleibt sie mit dem Bauch zu ihm: dort sieht man, wie sie sich eingewickelt hat)
    if (move === 'todD') yaw = Math.atan2(g.z - e.z, g.x - e.x);
  }
  // (Nullpunkt dieser Bilder ist der Boden: im Fallen hängt sie knapp darüber, siehe LOW und HEAD in art/blutschwinge.ts)
  const y = e.y + (move === 'todD' ? 0.42 : 0.53);
  return { who: BLUTSCHWINGE, x: e.x, y, z: e.z, vx: kx * push, vz: kz * push, vy, yaw, move, t: 0, seed: e.seed, down: false, end: gap < 1.6 && move !== 'todM' ? UNDERFOOT : BAT_LIE };
}

/** Die Toten: rutschen aus, schlagen auf, liegen, verblassen. */
export function stir(g: Game, bodies: Body[], dt: number): void {
  const A = g.arena;
  for (let i = bodies.length - BODIES - 1; i >= 0; i--) bodies[i].end = Math.min(bodies[i].end ?? LIE, bodies[i].t);
  for (let i = bodies.length - 1; i >= 0; i--) {
    const b = bodies[i];
    b.t += dt;
    if (b.t > (b.end ?? LIE) + FADE) {
      bodies.splice(i, 1);
      continue;
    }
    const v = Math.hypot(b.vx, b.vz);
    if (v > 0.05) {
      A.moveStep(b, b.vx * dt, b.vz * dt, 0.24);
      const k = Math.exp(-(b.down ? 7 : 2.6) * dt);
      b.vx *= k;
      b.vz *= k;
    }
    const F = FALLS[b.who.id][b.move]!;
    // (in der Glut bleibt nichts liegen: er verbrennt)
    if (!b.burnt && !(F.air && !b.down) && A.hasLava && A.inLava(b.x, b.z)) {
      b.burnt = true;
      b.end = Math.min(b.end ?? LIE, b.t + 0.35);
      g.sfx.sizzle(false);
    }
    const y = A.groundAt(b.x, b.z);
    if (F.air && !b.down) {
      // die Blutschwinge fällt, bis der Boden kommt: so lange trudelt sie
      b.vy = Math.max(-6.5, b.vy! - 13 * dt);
      b.y = Math.max(y, b.y + b.vy * dt);
      b.floor = y;
      const [from, count] = F.air;
      if (b.y <= y) b.t = F.hit / F.fps;
      else if (b.t * F.fps >= from + count) b.t -= count / F.fps;
    } else b.y = b.y > y ? Math.max(y, b.y - 3.5 * dt) : y;
    if (b.who === GERIPPE) echo(g, b, Math.floor((b.t - dt) * F.fps), Math.floor(b.t * F.fps));
    if (b.who === MARODEUR && F.stone && !b.rang && b.t * F.fps >= F.stone[0]) {
      b.rang = true;
      smash(g, b);
    } else if (b.who === SCHINDER && F.stone && !b.rang && b.t * F.fps >= F.stone[0]) {
      // das Beil fährt in den Boden und bleibt stecken
      b.rang = true;
      const c = Math.cos(b.yaw),
        s = Math.sin(b.yaw);
      const x = b.x + c * F.stone[1] + s * F.stone[2],
        z = b.z + s * F.stone[1] - c * F.stone[2];
      g.sfx.play(lodge(g.volAt(b.x, b.z)));
      for (let k = 0; k < 7; k++) {
        const a = k * 0.9 + b.seed;
        g.parts.spawn(x, b.y + 0.05, z, Math.cos(a) * 0.9, 0.7 + 1.1 * dice(b.seed, k), Math.sin(a) * 0.9, 0.35, 0.026, k & 1 ? EMBER : STEELY, 6, 0.4);
      }
    } else if (b.who === IRRLICHT && F.stone && !b.rang && b.t * F.fps >= F.stone[0]) {
      // die Kerze geht aus: ein Rauchfaden steigt vom Docht
      b.rang = true;
      g.sfx.play(snuff(g.volAt(b.x, b.z)));
      for (let k = 0; k < 6; k++) g.parts.spawn(b.x, b.y + 0.56, b.z, (dice(b.seed, k) - 0.5) * 0.14, 0.16 + 0.09 * k, (dice(b.seed, k + 9) - 0.5) * 0.14, 0.5 + 0.13 * k, 0.026, SMOKE, -0.2, 0);
    } else if (b.who === FEUERTEUFEL && F.stone && !b.rang && b.t * F.fps >= F.stone[0]) {
      // was an ihm brannte, geht aus: Rauch steigt vom Pfahl – oder er zerfällt, und die Asche stiebt
      b.rang = true;
      const vol = g.volAt(b.x, b.z);
      const ash = b.move === 'todK' || b.move === 'todM';
      g.sfx.play(ash ? collapse(vol) : smother(vol * 0.8));
      const y = b.move === 'todR' ? 0.95 : 0.3;
      for (let k = 0; k < (ash ? 16 : 6); k++) {
        const a = k * 2.4 + b.seed,
          v = ash ? 0.25 + 0.5 * dice(b.seed, k + 50) : 0.08;
        g.parts.spawn(b.x + Math.cos(a) * 0.12, b.y + (ash ? 0.15 + 0.5 * dice(b.seed, k + 30) : y), b.z + Math.sin(a) * 0.12, Math.cos(a) * v, 0.2 + 0.35 * dice(b.seed, k + 70), Math.sin(a) * v, 0.6 + 0.4 * dice(b.seed, k), 0.034, ash && k % 3 ? CINDER : SMOKE, ash ? 0.5 : -0.2, 0);
      }
    } else if (b.who === WIEDERGAENGER && F.stone && !b.rang && b.t * F.fps >= F.stone[0]) {
      // der Helm schlägt auf und rollt davon (hat er den Kopf in der Hand, bleibt der, wo er ist)
      b.rang = true;
      if (!b.worn) g.sfx.play(clank(g.volAt(b.x, b.z) * 0.6));
    } else if (b.who === GLOECKNER && F.stone && !b.rang && b.t * F.fps >= F.stone[0]) {
      // die Glocke schlägt auf und kullert – oder sie schwingt über ihm aus
      b.rang = true;
      const vol = g.volAt(b.x, b.z);
      if (b.move === 'todS') {
        if (!b.worn) g.sfx.play(knell(vol));
        continue;
      }
      g.sfx.play(topple(vol));
      const c = Math.cos(b.yaw),
        s = Math.sin(b.yaw);
      const x = b.x + c * F.stone[1] + s * F.stone[2],
        z = b.z + s * F.stone[1] - c * F.stone[2];
      for (let k = 0; k < 9; k++) {
        const a = k * 0.7 + b.seed;
        g.parts.spawn(x + Math.cos(a) * 0.16, b.y + 0.04, z + Math.sin(a) * 0.16, Math.cos(a) * 0.9, 0.5 + 0.9 * dice(b.seed, k), Math.sin(a) * 0.9, 0.45, 0.036, k % 3 ? DIRT : BRASS, 5, 0.3);
      }
    } else if (b.who === KLAGEWEIB && F.stone && !b.rang && b.t * F.fps >= F.stone[0]) {
      // sie fängt an zu zerfließen – oder ist fort, und nur ein paar Tränen stieben noch
      b.rang = true;
      const melts = b.move === 'todS';
      if (melts) g.sfx.play(dissolve(g.volAt(b.x, b.z)));
      for (let k = 0; k < 14; k++) {
        const a = k * 2.4 + b.seed,
          v = (melts ? 0.25 : 1.1) * (0.5 + dice(b.seed, k + 50));
        g.parts.spawn(b.x + Math.cos(a) * 0.1, b.y + (melts ? 0.3 + 0.7 * dice(b.seed, k) : 1.05), b.z + Math.sin(a) * 0.1, Math.cos(a) * v, (melts ? 0.2 : 0.9) + 0.7 * dice(b.seed, k + 70), Math.sin(a) * v, 0.8, 0.03, TEAR, melts ? 3 : 5, 1);
      }
    } else if (b.who === BASILISK && F.stone && !b.rang && b.t * F.fps >= F.stone[0]) {
      // der Kopf schlägt auf – oder der Stein, zu dem er geworden ist, birst
      b.rang = true;
      const vol = g.volAt(b.x, b.z);
      const bursts = b.move === 'todM';
      g.sfx.play(bursts ? rubble(vol) : knock(vol * 0.8));
      const c = Math.cos(b.yaw),
        s = Math.sin(b.yaw);
      const x = b.x + c * F.stone[1] + s * F.stone[2],
        z = b.z + s * F.stone[1] - c * F.stone[2];
      for (let k = 0; k < (bursts ? 26 : 8); k++) {
        const a = k * 2.4 + b.seed,
          v = (bursts ? 0.5 : 0.4) + 0.9 * dice(b.seed, k + 50);
        g.parts.spawn(x + Math.cos(a) * 0.14, b.y + (bursts ? 0.3 + 0.9 * dice(b.seed, k) : 0.05), z + Math.sin(a) * 0.14, Math.cos(a) * v, 0.5 + 1.3 * dice(b.seed, k + 70), Math.sin(a) * v, bursts ? 0.8 : 0.5, k % 4 ? 0.038 : 0.06, bursts ? (k % 5 === 0 ? DIRT : RUBBLE) : k % 2 ? GORE : MARROW, 7, 0.3);
      }
    } else if (b.who === ALB && F.stone && !b.rang && b.t * F.fps >= F.stone[0]) {
      // der Wecker schlägt auf – oder unter ihm tut sich der Mantel auf, oder er ist fort: dann stieben Sterne
      b.rang = true;
      const vol = g.volAt(b.x, b.z);
      if (b.move !== 'todS') g.sfx.play((b.move === 'todD' ? clunk : evaporate)(vol));
      for (let k = 0; k < (b.move === 'todD' ? 5 : 20); k++) {
        const a = k * 2.4 + b.seed,
          v = 0.3 + 0.7 * dice(b.seed, k + 50),
          up = b.move === 'todM' ? 0.2 + 1.1 * dice(b.seed, k) : 0.06;
        g.parts.spawn(b.x + Math.cos(a) * 0.22, b.y + up, b.z + Math.sin(a) * 0.22, Math.cos(a) * v, 0.3 + 0.9 * dice(b.seed, k + 70), Math.sin(a) * v, 0.9, k % 3 ? 0.024 : 0.036, k % 3 ? STARLIT : DUSK, k % 3 ? 0.6 : -0.3, k % 3 ? 1 : 0);
      }
    } else if (b.who === SCHEMEN && F.stone && !b.rang && b.t * F.fps >= F.stone[0]) {
      // eine Maske fällt auf den Boden: sie springt noch zweimal auf, kreiselt – oder zerbricht. Und manchmal kommen noch zwei
      b.rang = true;
      const vol = g.volAt(b.x, b.z);
      g.sfx.play(b.move === 'todM' ? splitMask(vol) : clack(vol * (b.move === 'todK' ? 0.4 : 1)));
      if (b.move === 'todD') g.sfx.play(spinDown(vol));
      if (b.move === 'todS') for (const k of [1, 2]) g.sfx.play(clack(vol, (k * 3) / F.fps, 1 - 0.12 * k));
    } else if (b.who === UNKE && F.stone && !b.rang && b.t * F.fps >= F.stone[0]) {
      // Gold fällt auf Stein – oder der Erste schlüpft
      b.rang = true;
      const vol = g.volAt(b.x, b.z);
      if (b.move === 'todD') g.sfx.play(hatch(vol));
      else if (b.move !== 'todX' || !b.worn) g.sfx.play(gold(vol, b.move === 'todM' ? 5 : 4));
    } else if (b.who === FUERST && F.stone && !b.rang && b.t * F.fps >= F.stone[0]) {
      // das Gesicht lächelt, es schluckt, der Boden bricht auf, es zerreißt ihn – oder die Krone kommt zur Ruhe
      b.rang = true;
      const vol = g.volAt(b.x, b.z);
      if (b.move === 'hut') g.sfx.play(gold(vol * 0.7, 4));
      else g.sfx.play(b.move === 'todR' ? absolved(vol) : b.move === 'todK' ? wailing(vol, 1.1) : b.move === 'todD' ? wailing(vol * 0.8, 1.3) : sundered(vol));
    } else if (F.stone && !b.rang && b.t * F.fps >= F.stone[0]) {
      // der Grabstein des Kolosses (der Kopf des Speiers) schlägt auf: es staubt, wo er landet
      b.rang = true;
      const c = Math.cos(b.yaw),
        s = Math.sin(b.yaw);
      const x = b.x + c * F.stone[1] + s * F.stone[2],
        z = b.z + s * F.stone[1] - c * F.stone[2];
      const head = b.who === SPEIER;
      g.sfx.play(head ? knock(g.volAt(b.x, b.z)) : slam(g.volAt(b.x, b.z) * 0.7));
      for (let k = 0; k < (head ? 5 : 10); k++) {
        const a = k * 0.63 + b.seed;
        g.parts.spawn(x + Math.cos(a) * 0.2, b.y + (b.move === 'todM' && !head ? 0.95 : 0.04), z + Math.sin(a) * 0.2, Math.cos(a) * 0.8, 0.5 + 0.7 * dice(b.seed, k), Math.sin(a) * 0.8, 0.5, 0.045, k % 3 ? DIRT : SMOKE, 3, 0);
      }
    }
    if (!b.down && b.t * F.fps >= F.hit) {
      b.down = true;
      if (b.who === MARODEUR || b.who === FLASCHENTEUFEL) {
        thud(g, b);
        continue;
      }
      if (b.who === GERIPPE) {
        land(g, b);
        continue;
      }
      if (b.move === 'hut') {
        if (b.who === SPEIER) g.sfx.play(knock(g.volAt(b.x, b.z) * 0.8));
        else if (b.who === BLAEHLING) g.sfx.play(clonk(g.volAt(b.x, b.z) * 0.7));
        else if (b.who === HAESCHER) g.sfx.play(clatter(g.volAt(b.x, b.z) * 0.8));
        else if (b.who === FEUERTEUFEL) g.sfx.play(knock(g.volAt(b.x, b.z) * 0.6));
        else if (b.who === WIEDERGAENGER) g.sfx.play(clank(g.volAt(b.x, b.z) * 0.5));
        else if (b.who === SCHINDER) g.sfx.play(flop(g.volAt(b.x, b.z) * 0.6));
        else if (b.who === GLOECKNER) {
          g.sfx.play(wreckage(g.volAt(b.x, b.z)));
          debris(g, b, 14);
        } else if (b.who === KLAGEWEIB) g.sfx.play(drape(g.volAt(b.x, b.z) * 0.3));
        else if (b.who === BASILISK) g.sfx.play(clank(g.volAt(b.x, b.z) * 0.55));
        else if (b.who === ALB) g.sfx.play(slump(g.volAt(b.x, b.z) * 0.4));
        else if (b.who === SCHEMEN) g.sfx.play(clack(g.volAt(b.x, b.z) * 0.5, 0, 1.3));
        else if (b.who === UNKE) g.sfx.play(plop(g.volAt(b.x, b.z) * 0.6));
        else if (b.who === FUERST) g.sfx.play(clank(g.volAt(b.x, b.z)));
        continue;
      }
      if (b.who === FUERST) {
        // ein Riese schlägt auf; das Gesicht schluckt den letzten Bissen; der Boden schließt sich – so oder so bebt er
        const vol = g.volAt(b.x, b.z);
        const soft = b.move === 'todK';
        g.sfx.play(soft ? gulped(vol) : toppled(vol));
        g.shake = Math.min(2.5, g.shake + (soft ? 0.4 : 1.2));
        for (let k = 0; k < (soft ? 10 : 36); k++) {
          const a = k * 2.4 + b.seed,
            v = 0.8 + 2 * dice(b.seed, k + 50),
            far = b.move === 'todD' ? 0.7 : 0.4;
          g.parts.spawn(b.x + Math.cos(a) * far, b.y + 0.06, b.z + Math.sin(a) * far, Math.cos(a) * v, 0.8 + 2 * dice(b.seed, k + 70), Math.sin(a) * v, 0.9, k % 4 ? 0.05 : 0.08, k % 3 === 0 ? SMOKE : k % 3 === 1 ? DIRT : b.move === 'todD' ? LOAM : GORE, 6, 0.2);
        }
        continue;
      }
      // (fällt der Brecher, ein Koloss oder ein Schinder, bebt der Boden)
      const big = b.who === BRECHER || b.who === KOLOSS || b.who === SCHINDER,
        vol = g.volAt(b.x, b.z);
      if (b.who === SPEIER) {
        // er ist aus Stein: Splitter statt Staub allein
        g.sfx.play(crumble(vol));
        for (let k = 0; k < 14; k++) {
          const a = k * 2.4 + b.seed,
            v = 0.7 + 1.3 * dice(b.seed, k + 50);
          g.parts.spawn(b.x + Math.cos(a) * 0.15, b.y + 0.12, b.z + Math.sin(a) * 0.15, Math.cos(a) * v, 1 + 1.6 * dice(b.seed, k + 70), Math.sin(a) * v, 0.8, k % 3 ? 0.04 : 0.065, STONE, 8, 0.3);
        }
      } else if (b.who === IRRLICHT) {
        // nur ein Schädel: es klappert, und Knochensplitter springen – kein Staub
        g.sfx.play(rattle(vol));
        for (let k = 0; k < 6; k++) {
          const a = k * 2.4 + b.seed,
            v = 0.5 + dice(b.seed, k + 50);
          g.parts.spawn(b.x + Math.cos(a) * 0.12, b.y + 0.06, b.z + Math.sin(a) * 0.12, Math.cos(a) * v, 0.8 + 1.2 * dice(b.seed, k + 70), Math.sin(a) * v, 0.6, 0.034, k % 3 ? MARROW : WISP, 8, 0.3);
        }
        continue;
      } else if (b.who === WICHT) {
        // Erde spritzt, wo er sich eingräbt; sonst Krumen und Saft
        const dig = b.move === 'todK';
        g.sfx.play(dig ? burrow(vol) : tumble(vol));
        for (let k = 0; k < (dig ? 12 : 6); k++) {
          const a = k * 2.4 + b.seed,
            v = 0.5 + 0.8 * dice(b.seed, k + 50);
          g.parts.spawn(b.x + Math.cos(a) * 0.14, b.y + 0.05, b.z + Math.sin(a) * 0.14, Math.cos(a) * v, (dig ? 1.4 : 0.7) + 1.1 * dice(b.seed, k + 70), Math.sin(a) * v, 0.6, 0.04, dig || k % 2 ? LOAM : FLESH, 8, 0.3);
        }
        continue;
      } else if (b.who === BLUTSCHWINGE) {
        // nasse Haut auf Stein: Blut spritzt; wer pflügt, wirbelt Staub auf
        const skid = b.move === 'todM';
        g.sfx.play(skid ? scrape(vol) : b.move === 'todD' ? stick(vol) : flop(vol));
        for (let k = 0; k < (skid ? 14 : 9); k++) {
          const a = k * 2.4 + b.seed,
            v = 0.5 + 0.9 * dice(b.seed, k + 50);
          g.parts.spawn(b.x + Math.cos(a) * 0.16, b.y + 0.05, b.z + Math.sin(a) * 0.16, Math.cos(a) * v + b.vx * 0.3, 0.7 + 1.1 * dice(b.seed, k + 70), Math.sin(a) * v + b.vz * 0.3, 0.6, 0.038, k % 3 === 0 || (skid && k % 2) ? DIRT : GORE, 7, 0.2);
        }
        continue;
      } else if (b.who === WIEDERGAENGER) {
        // Eisen und Knochen auf Stein, und das Licht entweicht: grüne Funken steigen auf
        g.sfx.play(clank(vol * (b.move === 'todK' ? 0.7 : 1)));
        g.sfx.play(fade(vol));
        for (let k = 0; k < 16; k++) {
          const a = k * 2.4 + b.seed,
            v = 0.4 + 0.9 * dice(b.seed, k + 50);
          if (k % 3 === 0) g.parts.spawn(b.x + Math.cos(a) * 0.12, b.y + 0.25, b.z + Math.sin(a) * 0.12, Math.cos(a) * 0.3, 0.7 + 0.8 * dice(b.seed, k + 70), Math.sin(a) * 0.3, 0.9, 0.03, CORPSE, -0.4, 1);
          else g.parts.spawn(b.x + Math.cos(a) * 0.16, b.y + 0.06, b.z + Math.sin(a) * 0.16, Math.cos(a) * v, 0.6 + 1.1 * dice(b.seed, k + 70), Math.sin(a) * v, 0.6, 0.036, k % 3 === 1 ? MARROW : k & 1 ? RUST : DIRT, 7, 0.3);
        }
        continue;
      } else if (b.who === FEUERTEUFEL) {
        // er ist aus Kohle: der Pfahl fährt in den Boden, sonst klappert es, und Funken stieben
        g.sfx.play(b.move === 'todR' ? ram(vol) : collapse(vol * (b.move === 'todX' ? 1 : 0.5)));
        for (let k = 0; k < (b.move === 'todK' || b.move === 'todM' ? 5 : 12); k++) {
          const a = k * 2.4 + b.seed,
            v = 0.5 + 0.9 * dice(b.seed, k + 50);
          g.parts.spawn(b.x + Math.cos(a) * 0.14, b.y + 0.06, b.z + Math.sin(a) * 0.14, Math.cos(a) * v, 0.7 + 1.3 * dice(b.seed, k + 70), Math.sin(a) * v, 0.6, 0.034, k % 3 ? COAL : EMBER, 7, 0.3);
        }
        continue;
      } else if (b.who === KLAGEWEIB) {
        // viel nasses Tuch und fast nichts darin: kein Staub, nur Tropfen (und von der, die es verschluckt hat, das Krüglein)
        if (b.move !== 'todS') g.sfx.play((b.move === 'todM' ? phial : drape)(vol));
        for (let k = 0; k < 12; k++) {
          const a = k * 2.4 + b.seed,
            v = 0.4 + 0.8 * dice(b.seed, k + 50);
          g.parts.spawn(b.x + Math.cos(a) * 0.16, b.y + 0.05, b.z + Math.sin(a) * 0.16, Math.cos(a) * v, 0.6 + 1.1 * dice(b.seed, k + 70), Math.sin(a) * v, 0.55, 0.03, TEAR, 7, 1);
        }
        continue;
      } else if (b.who === BASILISK) {
        // viel Leib: er schlägt schwer auf, in zwei, drei Zügen. (Was zu Stein geworden ist, liegt schon da)
        const stone = b.move === 'todM';
        if (!stone) g.sfx.play((b.move === 'todX' ? splat : coils)(vol));
        for (let k = 0; k < 12; k++) {
          const a = k * 2.4 + b.seed,
            v = 0.5 + 0.8 * dice(b.seed, k + 50);
          g.parts.spawn(b.x + Math.cos(a) * 0.3, b.y + 0.05, b.z + Math.sin(a) * 0.3, Math.cos(a) * v, 0.5 + 0.9 * dice(b.seed, k + 70), Math.sin(a) * v, 0.5, 0.04, stone ? RUBBLE : k % 3 ? DIRT : GORE, 5, 0.2);
        }
        continue;
      } else if (b.who === ALB) {
        // dürres Gebein in viel Stoff: es klappert kaum. Nur das Gebiss, das zuletzt herunterfällt, hört man bis in die Ecken
        g.sfx.play((b.move === 'todM' ? dentures : slump)(vol * (b.move === 'todS' ? 0.4 : 1)));
        if (b.move === 'todX' || b.move === 'todK') g.sfx.play(clunk(vol * 0.8));
        if (b.move === 'todM' || b.move === 'todS') continue;
        for (let k = 0; k < 12; k++) {
          const a = k * 2.4 + b.seed,
            v = 0.4 + 0.8 * dice(b.seed, k + 50);
          g.parts.spawn(b.x + Math.cos(a) * 0.2, b.y + 0.05, b.z + Math.sin(a) * 0.2, Math.cos(a) * v, 0.5 + 0.9 * dice(b.seed, k + 70), Math.sin(a) * v, 0.6, 0.034, k % 3 === 0 ? STARLIT : k % 3 === 1 ? DUSK : DIRT, 3, k % 3 === 0 ? 1 : 0);
        }
        continue;
      } else if (b.who === SCHEMEN) {
        // es war nur ein Kostüm: Stoff und Schellen, ein paar Flicken stieben auf, und was ihn getragen hat, steigt davon
        g.sfx.play(empty(vol));
        for (let k = 0; k < 14; k++) {
          const a = k * 2.4 + b.seed,
            v = 0.4 + 0.8 * dice(b.seed, k + 50),
            ghost = k % 3 === 0;
          g.parts.spawn(b.x + Math.cos(a) * 0.2, b.y + (ghost ? 0.25 : 0.05), b.z + Math.sin(a) * 0.2, Math.cos(a) * v * (ghost ? 0.3 : 1), 0.5 + 0.9 * dice(b.seed, k + 70), Math.sin(a) * v * (ghost ? 0.3 : 1), ghost ? 1.1 : 0.6, ghost ? 0.03 : 0.036, ghost ? SPECTRAL : MOTLEY[k % 3], ghost ? -0.4 : 4, ghost ? 1 : 0);
        }
        continue;
      } else if (b.who === UNKE) {
        // nass und schwer: sie klatscht auf, und Brunnenwasser spritzt (sinkt sie nur zusammen, leiser)
        g.sfx.play((b.move === 'todK' || b.move === 'todD' ? plop : slap)(vol));
        for (let k = 0; k < 16; k++) {
          const a = k * 2.4 + b.seed,
            v = (b.move === 'todS' ? 0.8 : 0.4) + 0.8 * dice(b.seed, k + 50);
          g.parts.spawn(b.x + Math.cos(a) * 0.3, b.y + 0.05, b.z + Math.sin(a) * 0.3, Math.cos(a) * v, 0.6 + 1.1 * dice(b.seed, k + 70), Math.sin(a) * v, 0.6, 0.038, k % 4 === 0 ? DIRT : BROTHY, 7, 0.2);
        }
        continue;
      } else if (b.who === BLAEHLING) g.sfx.play(splat(vol));
      else g.sfx.sack(vol, b.who === BRECHER || b.who === SCHINDER);
      // (fällt der Glöckner, fällt auch sein Turm)
      if (b.who === GLOECKNER && !b.worn && b.move !== 'todS') {
        g.sfx.play(wreckage(vol));
        debris(g, b, 12);
      }
      if (big) g.shake = Math.min(2.5, g.shake + 0.5 * vol);
      const n = big ? 20 : 9,
        w = big ? 1.5 : 1;
      for (let k = 0; k < n; k++) {
        const a = k * 0.7 + b.seed;
        g.parts.spawn(b.x + Math.cos(a) * 0.3 * w, b.y + 0.04, b.z + Math.sin(a) * 0.3 * w, Math.cos(a) * 0.9 * w, 0.5 + 0.5 * dice(b.seed, k), Math.sin(a) * 0.9 * w, 0.45 * w, 0.045, DIRT, 2.5, 0);
      }
    }
  }
}

/** Wo das Gestell des Glöckners aufschlägt, fliegen Späne und Staub. */
function debris(g: Game, b: Body, n: number): void {
  for (let k = 0; k < n; k++) {
    const a = k * 2.4 + b.seed,
      v = 0.5 + 0.9 * dice(b.seed, k + 50);
    g.parts.spawn(b.x - Math.cos(b.yaw) * 0.12 + Math.cos(a) * 0.3, b.y + 0.05, b.z - Math.sin(b.yaw) * 0.12 + Math.sin(a) * 0.3, Math.cos(a) * v, 0.6 + 1.1 * dice(b.seed, k + 70), Math.sin(a) * v, 0.55, 0.038, k % 3 === 0 ? DIRT : k % 4 ? SPLINTER : MOSS, 6, 0.3);
  }
}

// ---------------------------------------------------------------- Das Bild

export interface Look {
  frame: Frame;
  flip: boolean;
}
const shown: Look = { frame: null as unknown as Frame, flip: false };

/** Welches Bild einer Bewegung man von der Kamera aus sieht. */
function pick(who: Figur, r: Renderer, cam: Camera, x: number, z: number, yaw: number, move: MoveName, f: number, rx: number, rz: number, worn = false): Look {
  const vx = cam.x - x,
    vz = cam.z - z;
  const d = Math.hypot(vx, vz) || 1e-3;
  // rechts im Bild, quer zum Blick auf ihn
  let sx = vz / d,
    sz = -vx / d;
  if (sx * rx + sz * rz < 0) {
    sx = -sx;
    sz = -sz;
  }
  const c = Math.cos(yaw),
    s = Math.sin(yaw);
  const a = (Math.atan2(c * sx + s * sz, (c * vx + s * vz) / d) * 180) / Math.PI;
  const n = who.dirs(move);
  let k: number,
    flip = false;
  if (n === 3) k = Math.round(clamp(a, -45, 45) / 45) + 1;
  else {
    k = Math.round(a / 45);
    if (n === 5) {
      flip = k < 0;
      k = Math.abs(k);
    } else k = (k + 8) & 7;
  }
  const px = (r.resScale * 208) / d;
  shown.frame = who.frame(r, move, k, f, px < SCALE * NEAR, worn);
  shown.flip = flip;
  return shown;
}

/** Atmen auf Wache; ab und zu sieht er nach links und nach rechts */
function idle(e: Enemy, time: number): number {
  const c = (time * 0.24 + e.seed) % 1;
  return c < 0.6 ? [0, 1, 2, 3][Math.floor((c / 0.3) * 4) & 3] : c < 0.76 ? 4 : c < 0.82 ? 0 : c < 0.96 ? 5 : 0;
}

/** Von e aus: wo die Kamera ist (Bogenmaß) */
const g8 = (cam: Camera, e: Enemy): number => Math.atan2(cam.z - e.z, cam.x - e.x);
/** Schemen: um so viele Achtel ist die Maske gegen den Leib gedreht (nach links), wenn sie dorthin sieht und er in Richtung yaw steht */
const facing = (to: number, yaw: number): number => Math.round((-angDiff(to, yaw) * 4) / Math.PI) & 7;

/** Feuerteufel: welches Bild vom Jonglieren gerade dran ist */
const juggling = (time: number, seed: number): number => Math.floor(time * 11 + seed * 5) % FEUERTEUFEL.length('bereit');

/** Was er gerade zeigt; null, wenn das keine gezeichnete Figur ist. */
export function look(r: Renderer, cam: Camera, e: Enemy, time: number, rx: number, rz: number): Look | null {
  const who = CAST[e.type];
  if (!who) return null;
  const f = figureOf(e);
  let move: MoveName = 'bereit',
    n = Math.floor(time * 1.6 + e.seed) & 1;
  if (f.demo) return parade(who, r, cam, e, f, time, rx, rz);
  if (e.type === 'lord') {
    const q = reigns(e, f, time);
    return pick(who, r, cam, e.x, e.z, f.yaw, q.move, q.n + f.turns * who.span(q.move), rx, rz, f.bare);
  }
  if (e.type === 'marauder' || e.type === 'familiar') {
    const q = guise(e, f, time);
    return pick(who, r, cam, e.x, e.z, f.yaw, q.move, q.n + f.turns * who.span(q.move), rx, rz, f.bare);
  }
  if (e.type === 'rattler') {
    const q = posture(e, f, time);
    return pick(who, r, cam, e.x, e.z, f.yaw, q.move, q.n, rx, rz, f.bare);
  }
  const gun = shotgun(e);
  if (e.type === 'trooper' && (e.state === S_WINDUP || e.state === S_RECOVER) && e.daze <= 0) {
    // im Seitwärtsgehen gehören zu jedem Schrittbild zwei Schüsse: aus der Rechten und aus der Linken
    const ph = Math.floor(f.ph * 8) & 7;
    if (e.state === S_WINDUP) move = e.act === 2 ? 'rolle' : 'zielen';
    else if (e.volley > 0 || e.fuse > 0) move = e.fuse > 0 ? 'feuer' : 'seit';
    else move = 'laden';
    n = move === 'feuer' ? ph * 2 + (f.shots & 1) : move === 'seit' ? ph : step(who, move, e.t);
  } else if (e.type === 'maw' && e.act > 0 && (e.state === S_WINDUP || e.state === S_RECOVER) && e.daze <= 0) {
    // das Rippenmaul klappt die Brust auf, speit – oder würgt an dem, was es verschluckt hat
    if (e.state === S_WINDUP) {
      const k = e.t / MAW_OPEN;
      move = 'zielen';
      n = k < 0.22 ? 0 : k < 0.45 ? 1 : 2 + (Math.floor(time * 14) & 1);
    } else if (e.act === ACT_CHOKE) {
      move = 'wuergen';
      n = e.t < 0.16 ? 0 : 1 + (Math.floor((e.t - 0.16) * 5) % 3);
    } else {
      move = 'feuer';
      n = e.fuse > 0 ? Math.floor(e.fuse * 18) % 3 : e.volley > 0 || e.t < 0.6 ? 3 : 4;
    }
  } else if (e.type === 'spitter') {
    // er holt aus: man sieht die Galle den Hals hinaufsteigen – und dann kommt sie
    if (e.daze <= 0 && (e.state === S_WINDUP || e.state === S_RECOVER)) {
      move = e.state === S_WINDUP ? 'zielen' : 'feuer';
      n = step(who, move, e.t);
    } else if (f.hurtT > 0 || e.daze > 0) {
      move = 'treffer';
      n = f.hurtT > 0 ? f.hurtK * 2 + (f.hurtT < HURT.sp * 0.45 ? 1 : 0) : Math.floor(time * 3 + e.seed) & 1 ? 5 : 3;
    } else {
      move = f.gait || 'wache';
      n = Math.floor(f.ph * (f.gait ? 8 : 4)) & (f.gait ? 7 : 3);
      if (move === 'seit') n += 8 * f.turns;
    }
  } else if (e.type === 'skull') {
    // es holt nicht aus: es fliegt heran, und wer nah genug steht, sieht in den offenen Rachen
    if (f.hurtT > 0 || e.daze > 0) {
      move = 'treffer';
      n = f.hurtT > 0 ? f.hurtK * 2 + (f.hurtT < HURT.ir * 0.45 ? 1 : 0) : Math.floor(time * 3 + e.seed) & 1 ? 5 : 3;
    } else if (f.cue > 0 && f.cue <= GAPE.length) {
      move = 'zielen';
      n = f.cue < 3 ? f.cue - 1 : 2 + (Math.floor(time * 12 + e.seed) & 1);
    } else {
      move = f.gait || 'wache';
      n = Math.floor(f.ph * (f.gait ? 8 : 4)) & (f.gait ? 7 : 3);
      if (move === 'seit') n += 8 * f.turns;
    }
  } else if (e.type === 'bat') {
    // sie schreit und stößt herab, einmal mit den Zähnen, einmal mit den Krallen voran; ist sie vorbei, fängt sie sich ab
    const claws = f.blows & 1;
    if (e.state === S_LEAP) {
      const gx = cam.x - e.x,
        gz = cam.z - e.z;
      move = claws ? 'krallen' : 'sturz';
      n = e.struck || gx * e.leapX + gz * e.leapZ < 0 ? 5 : gx * gx + gz * gz < SNAP * SNAP ? 4 : e.t < 0.07 ? 0 : 1 + (Math.floor(time * 17 + e.seed) % 3);
    } else if (f.hurtT > 0) {
      move = 'treffer';
      n = f.hurtK * 2 + (f.hurtT < HURT.bs * 0.45 ? 1 : 0);
    } else if (lost(e)) {
      move = 'taumel';
      n = Math.floor(f.ph * 8) & 7;
    } else if (e.state === S_WINDUP) {
      move = claws ? 'quer' : 'zielen';
      n = step(who, move, e.t);
      if (n > 2) n = 3 + (Math.floor(time * 24 + e.seed) & 1);
    } else {
      move = f.gait || 'wache';
      n = move === 'wirbel' ? Math.min(7, Math.floor((Math.max(0, f.whirl) / ROLL) * 8)) : Math.floor(f.ph * (f.gait ? 8 : 4)) & (f.gait ? 7 : 3);
      if (move === 'seit') n += 8 * f.turns;
    }
  } else if (e.type === 'revenant' && (e.state === S_DOWN || (e.state === S_SPAWN && e.lives === 0))) {
    // er zerfällt, liegt da und glimmt – dann regt es sich, und das Licht zieht ihn wieder hoch (trifft man sein Gebein, zuckt es)
    const wake = e.t - (DOWN_TIME - DOWN_STIR);
    if (e.state === S_SPAWN) {
      move = 'aufstehen';
      n = Math.min(who.length(move) - 1, Math.floor((e.t / e.spawnT) * who.length(move)));
    } else if (e.t < CRUMBLE) {
      move = 'zerfall';
      n = Math.min(who.length(move) - 1, Math.floor((e.t / CRUMBLE) * who.length(move)));
    } else {
      move = 'haufen';
      n = f.hurtT > 0 ? 6 + (Math.floor(time * 26) % 6) : wake > 0 ? 4 + Math.min(3, Math.floor((wake / DOWN_STIR) * 5)) + (Math.floor(time * 20 + e.seed) & 3) : Math.floor(time * 2.6 + e.seed) & 3;
    }
    return pick(who, r, cam, e.x, e.z, f.yaw, move, n, rx, rz, e.state === S_SPAWN);
  } else if (e.type === 'pyro' && (e.state === S_WINDUP || e.state === S_RECOVER) && e.daze <= 0) {
    // er holt sich das Feuer vom Pfahl und stemmt es über den Kopf (oder zieht es hinter die Hüfte) – dort lodert es, bis er wirft – und freut sich
    const low = f.blows & 1;
    move = e.state === S_WINDUP ? (low ? 'quer' : 'zielen') : low ? 'schwung' : 'feuer';
    n = step(who, move, e.t);
    if (e.state === S_WINDUP && n > 2) n = 3 + (Math.floor(time * 13) & 1);
  } else if (e.type === 'bloater' && (e.state === S_WINDUP || e.state === S_RECOVER) && e.daze <= 0) {
    // er bläht sich auf: der Strick spannt, reißt – und dann reißt er (ein Danach gibt es für ihn nicht)
    if (e.state === S_WINDUP) {
      move = 'zielen';
      n = step(who, move, e.t);
    }
  } else if (e.type === 'leaper' && (e.state === S_LEAP || ((e.state === S_WINDUP || e.state === S_RECOVER) && e.daze <= 0))) {
    // er duckt sich, setzt, landet und schüttelt sich – beirren lässt er sich dabei nicht
    move = e.state === S_WINDUP ? 'hoch' : 'hieb';
    if (e.state === S_LEAP) {
      const k = 1 - e.leapT / e.leapD;
      n = k < 0.26 ? 0 : k < 0.7 ? 1 : 2;
    } else n = step(who, move, e.state === S_WINDUP ? e.t : LANDED + e.t);
  } else if (e.type === 'flayer' && e.daze > 0 && f.rump >= 0) {
    // er sitzt, schüttelt den Kopf, zieht sich einen neuen Haken aus der Schulter und stemmt sich hoch (beim Aufschlag genau dann, wenn es kracht)
    const k = f.rump / f.sits;
    move = 'sitz';
    n = f.rump < 0.1 ? 0 : f.rump < 0.2 ? 1 : k < 0.36 ? 2 : k < 0.5 ? 3 : k < 0.64 ? 4 : k < 0.79 ? 5 : k < 0.9 ? 6 : 7;
  } else if (e.type === 'flayer' && e.act === 1 && e.daze <= 0 && e.state === S_WINDUP) {
    // der Haken kreist über ihm, dann dreht er sich selbst mit
    const k = 1 - (hurlAt(e) - e.t) / HAMMER;
    move = k < 0 ? 'schleuder' : 'drehung';
    n = k < 0 ? Math.floor(e.t * ORBITS * 8) & 7 : Math.min(4, Math.floor(k * 5));
  } else if (e.type === 'flayer' && e.act === 1 && e.daze <= 0 && e.state === S_RECOVER) {
    // ... er lässt los, sieht hinterher – und holt Hand über Hand wieder ein
    move = f.chain === HAUL.caught ? 'ziehen' : f.chain === HAUL.back ? 'einholen' : 'wurf';
    n = move === 'wurf' ? step(who, move, e.t) : Math.floor((f.ph - Math.floor(f.ph)) * who.length(move));
  } else if ((e.type === 'revenant' || e.type === 'flayer') && blow(f) === 2 && e.daze <= 0 && (e.state === S_WINDUP || e.state === S_RECOVER)) {
    // jeder dritte Schlag: die flache Klinge, weit herum
    move = 'maehen';
    n = e.state === S_WINDUP ? Math.min(2, step(who, move, e.t)) : step(who, move, (e.type === 'flayer' ? 0.45 : 0.3) + e.t);
  } else if (e.type === 'ringer' && (e.state === S_WINDUP || e.state === S_RECOVER) && e.daze <= 0) {
    // er läutet: am Seil – oder, seit sie ihm auf dem Kopf sitzt, mit dem Klöppel. Hat er ausgeholt, zittert er noch
    if (e.state === S_WINDUP) move = f.bare ? 'quer' : 'hoch';
    else move = f.bare ? 'schwung' : 'hieb';
    n = step(who, move, e.t);
  } else if (e.type === 'ringer' && f.rump >= 0 && e.daze <= 0) {
    // die Glocke ist ihm eben über den Kopf gefallen
    move = 'taumel';
    n = Math.min(7, f.rump < 0.09 ? 0 : 1 + Math.floor(((f.rump - 0.09) / (STUCK - 0.09)) * 7));
  } else if (e.type === 'banshee' && (e.state === S_WINDUP || e.state === S_RECOVER) && e.daze <= 0) {
    // sie holt Luft: alles, was an ihr weht, zieht es zum Mund – mal mit ausgebreiteten Armen, mal zusammengekrümmt. Dann schreit sie
    const low = f.blows & 1;
    move = e.state === S_WINDUP ? (low ? 'quer' : 'hoch') : low ? 'schwung' : 'hieb';
    n = step(who, move, e.t);
    if (e.state === S_WINDUP && n > 5) n = 6 + (Math.floor(time * 22) & 1);
  } else if (e.type === 'banshee' && f.rump >= 0 && e.daze <= 0) {
    // der Schleier ist fort: sie schämt sich
    move = 'taumel';
    n = Math.min(7, Math.floor((f.rump / BARED) * 8));
  } else if (e.type === 'basilisk' && (e.state === S_WINDUP || e.state === S_RECOVER) && e.daze <= 0) {
    // er starrt: mal richtet er sich auf und spreizt den Schild, mal duckt er sich dahinter und stellt den Schwanz auf. Dann brennt er – oder der
    // Blick ist gebrochen, die Klappen sind zu, und er schüttelt den Kopf
    const low = f.blows & 1;
    if (e.state === S_WINDUP) {
      move = low ? 'quer' : 'hoch';
      n = step(who, move, e.mark === 'haste' || e.frenzy > 0 ? e.t / 0.75 : e.t);
      if (n > 5) n = 6 + (Math.floor(time * 22) & 1);
    } else if (e.act === 0) {
      move = 'taumel';
      n = Math.min(7, Math.floor((e.t / e.def.recover) * 8));
    } else {
      move = low ? 'schwung' : 'hieb';
      n = step(who, move, e.t);
    }
  } else if (e.type === 'basilisk' && f.rump >= 0 && e.daze <= 0) {
    // das Eisen ist ab
    move = 'toben';
    n = Math.min(7, Math.floor((f.rump / FREED) * 8));
  } else if (e.type === 'alb' && (e.state === S_WINDUP || e.state === S_RECOVER) && e.daze <= 0) {
    // er zeigt sich: hoch aufgerichtet, mit ausgebreitetem Mantel – oder er lockt mit einer Hand und schlägt mit der anderen, die man nicht sieht
    const b = blow(f);
    if (e.state === S_WINDUP) {
      move = b === 0 ? 'hoch' : b === 1 ? 'quer' : 'maehen';
      n = step(who, b === 1 ? 'quer' : 'hoch', e.mark === 'haste' || e.frenzy > 0 ? e.t / 0.7 : e.t);
      if (n > 5) n = 6 + (Math.floor(time * 24) & 1);
    } else {
      move = b === 0 ? 'hieb' : b === 1 ? 'schwung' : 'maehen';
      n = step(who, move, e.t) + (b === 2 ? 8 : 0);
    }
  } else if (e.type === 'alb' && e.daze > 0) {
    // geblendet: er hält sich die Hände vors Gesicht und blinzelt hindurch
    move = 'taumel';
    n = Math.floor(time * 7 + e.seed * 3) & 7;
  } else if (e.type === 'alb' && f.rump >= 0) {
    // die Mütze ist fort
    move = 'toben';
    n = Math.min(7, Math.floor((f.rump / HATLESS) * 8));
  } else if (e.type === 'wraith' && e.state === S_FADE) {
    // er löst sich auf, wie er gerade steht
    move = 'zerfall';
    n = facing(g8(cam, e), f.yaw) * 8 + Math.min(7, Math.floor((e.t / FADE_TIME) * 8));
  } else if (e.type === 'wraith' && e.state === S_SPAWN) {
    // ... und setzt sich wieder zusammen
    move = 'aufstehen';
    n = Math.min(7, Math.floor((e.t / e.spawnT) * 8));
  } else if (e.type === 'wraith' && (e.state === S_WINDUP || (e.state === S_RECOVER && e.t <= STRUCK)) && e.daze <= 0) {
    // er nimmt die Maske ab, lässt sie nach oben klappen oder verbeugt sich, und in dem Loch dahinter wird es hell. Dann greift er zu
    const b = blow(f);
    if (e.state === S_WINDUP) {
      move = b === 0 ? 'hoch' : b === 1 ? 'quer' : 'maehen';
      n = step(who, b === 1 ? 'quer' : 'hoch', e.mark === 'haste' || e.frenzy > 0 ? e.t / 0.7 : e.t);
      if (n > 5) n = 6 + (Math.floor(time * 24) & 1);
    } else {
      move = b === 0 ? 'hieb' : b === 1 ? 'schwung' : 'maehen';
      n = step(who, move, e.t) + (b === 2 ? 8 : 0);
    }
  } else if (e.type === 'wraith' && e.daze > 0) {
    // die Maske ist ihm verrutscht und dreht sich
    move = 'taumel';
    n = Math.floor(time * 7 + e.seed * 3) & 7;
  } else if (e.type === 'wraith' && f.rump >= 0) {
    // sie ist gesprungen
    move = 'toben';
    n = Math.min(7, Math.floor((f.rump / CRACKED) * 8));
  } else if (e.type === 'toad' && (e.state === S_WINDUP || e.state === S_RECOVER) && e.daze <= 0) {
    // sie holt Galle hoch: mit der Kehle, mit den Händen – oder mit dem, was sie auf dem Rücken trägt
    const b = f.chain;
    if (e.state === S_WINDUP) {
      move = b === SPITS.sac ? 'hoch' : b === SPITS.hands ? 'quer' : 'maehen';
      n = step(who, b === SPITS.hands ? 'quer' : 'hoch', e.mark === 'haste' || e.frenzy > 0 ? e.t / 0.7 : e.t);
      if (n > 5) n = 6 + (Math.floor(time * 24) & 1);
    } else {
      move = b === SPITS.sac ? 'hieb' : b === SPITS.hands ? 'schwung' : 'maehen';
      n = step(who, move, e.t) + (b === SPITS.brood ? 8 : 0);
    }
  } else if (e.type === 'toad' && e.daze > 0) {
    // der Unkenreflex: sie biegt sich durch und zeigt, wie giftig sie ist
    move = 'taumel';
    n = Math.floor(time * 6 + e.seed * 3) & 7;
  } else if (e.type === 'toad' && f.rump >= 0) {
    // die Krone ist ab
    move = 'toben';
    n = Math.min(7, Math.floor((f.rump / SHED) * 8));
  } else if (e.type === 'gunner' && e.fuse > 0) {
    move = 'feuer';
    n = f.shots % 3;
  } else if (e.type !== 'gunner' && e.type !== 'wraith' && e.type !== 'toad' && e.daze <= 0 && (e.state === S_WINDUP || e.state === S_RECOVER)) {
    const turns = (e.type === 'thug' || e.type === 'grunt' || e.type === 'brute' || e.type === 'maw') ? (f.blows & 1) === 1 : (e.type === 'revenant' || e.type === 'flayer') && blow(f) === 1;
    // Schläger, Söldner, Brecher, Ghul, Koloss, Rippenmaul, Wiedergänger und Schinder lassen sich im Schlag nicht beirren: wer ausholt, dem sieht man es an
    if (e.state === S_WINDUP) move = gun ? 'zielen' : turns ? 'quer' : 'hoch';
    else if (gun) move = e.t < KICK[who.id] ? 'feuer' : 'laden';
    else move = turns ? 'schwung' : 'hieb';
    n = step(who, move, move === 'laden' ? e.t - KICK[who.id] : e.t);
  } else if (f.hurtT > 0 || e.daze > 0) {
    move = 'treffer';
    n = f.hurtT > 0 ? f.hurtK * 2 + (f.hurtT < HURT[who.id] * 0.45 ? 1 : 0) : Math.floor(time * 3 + e.seed) & 1 ? 5 : 3;
  } else if (e.state === S_WINDUP) {
    const k = e.t / e.def.windup;
    move = 'zielen';
    n = k < 0.16 ? 0 : k < 0.34 ? 1 : k < 0.6 ? 2 : 3;
  } else if (e.state === S_RECOVER && e.type !== 'wraith') {
    move = 'feuer';
    n = e.volley > 0 || e.t < 0.42 ? 3 : 4;
  } else if (e.post && f.gait === '') {
    move = 'wache';
    n = idle(e, time);
  } else if (e.state === S_SPAWN || f.gait) {
    move = f.gait || 'rennen';
    n = Math.floor((f.gait ? f.ph : time * 1.5) * 8) & 7;
    if ((e.type === 'leaper' || e.type === 'pyro' || e.type === 'revenant' || e.type === 'flayer' || e.type === 'ringer' || e.type === 'banshee' || e.type === 'basilisk' || e.type === 'alb' || e.type === 'toad') && (move === 'seit' || move === 'flucht')) n += 8 * f.turns;
    // (der Leib tanzt, die Maske bleibt beim Spieler)
    if (e.type === 'wraith' && move === 'gehen') n += facing(g8(cam, e), f.yaw) * 8;
    if (move === 'wirbel') n = Math.min(who.length(move) - 1, Math.floor((Math.max(0, f.whirl) / WHIRL) * who.length(move)));
  } else if (e.type === 'revenant') {
    // er lauert: er wiegt sich, und ab und zu hebt er die Klinge
    const c = (time * 0.5 + e.seed) % 1;
    n = c > 0.76 ? 3 : [0, 1, 2, 1][Math.floor(c * 10) & 3];
  } else if (e.type === 'flayer') {
    // er lauert, und der Haken pendelt vor seinen Füßen
    n = Math.floor(time * 4.4 + e.seed) & 3;
  } else if (e.type === 'ringer') {
    // er steht: mal schnauft er, mal horcht er, ob ihm noch jemand zuhört
    const c = (time * 0.21 + e.seed) % 1;
    move = c < 0.6 ? 'wache' : 'bereit';
    n = c < 0.6 ? Math.floor(c * 20) % 6 : Math.floor(c * 24) & 3;
  } else if (e.type === 'banshee') {
    // sie weint in ihre Hände – oder ringt sie
    const c = (time * 0.19 + e.seed) % 1;
    move = c < 0.65 ? 'wache' : 'bereit';
    n = c < 0.65 ? [0, 1, 2, 3, 0, 1, 2, 3, 4, 4, 5, 5][Math.floor((c / 0.65) * 12)] : Math.floor(c * 20) & 3;
  } else if (e.type === 'basilisk') {
    // er liegt da und züngelt – oder er wiegt sich, und es rasselt
    const c = (time * 0.23 + e.seed) % 1;
    move = c < 0.55 ? 'wache' : 'bereit';
    n = c < 0.55 ? [0, 1, 2, 3, 4, 0, 1, 2, 5, 5, 4][Math.floor((c / 0.55) * 11)] : Math.floor(c * 22) & 3;
  } else if (e.type === 'alb') {
    // er hockt da und wippt, zieht den Wecker auf und horcht daran – oder er steht über einem, und die Finger trommeln auf Luft
    const c = (time * 0.17 + e.seed) % 1;
    // (steht er schon vor einem, hockt er sich nicht mehr hin)
    const near = Math.hypot(e.x - cam.x, e.z - cam.z) < 2.6;
    move = c < 0.7 && !near ? 'wache' : 'bereit';
    n = move === 'wache' ? [0, 1, 2, 3, 0, 1, 2, 3, 4, 4, 5, 5, 5][Math.floor((c / 0.7) * 13)] : Math.floor(time * 6 + e.seed) & 3;
  } else if (e.type === 'wraith') {
    // er wartet auf die Musik und sieht nach, ob in der Maske noch jemand ist – oder er bittet einen, der vor ihm steht, um den nächsten Tanz
    const c = (time * 0.2 + e.seed) % 1;
    const near = Math.hypot(e.x - cam.x, e.z - cam.z) < 2.6;
    move = c < 0.62 && !near ? 'wache' : 'bereit';
    n = move === 'wache' ? [0, 1, 2, 3, 0, 1, 2, 3, 4, 4, 5, 5, 5][Math.floor((c / 0.62) * 13)] : Math.floor(time * 5 + e.seed) & 3;
  } else if (e.type === 'toad') {
    // sie sitzt da, die Kehle geht, und ab und zu leckt sie sich über das eigene Auge – oder sie wiegt sich, und die auf ihrem Rücken tuscheln
    const c = (time * 0.19 + e.seed) % 1;
    move = c < 0.62 ? 'wache' : 'bereit';
    n = c < 0.62 ? [0, 1, 2, 3, 0, 1, 2, 3, 4, 4, 0, 5, 5][Math.floor((c / 0.62) * 13)] : Math.floor(c * 24) & 3;
  } else if (e.type === 'pyro') {
    // er hat nichts zu tun und jongliert
    n = juggling(time, e.seed);
  }
  // (dem Brecher sieht man an, wenn die Hälfte seiner Rüstung hin ist, dem Söldner, wenn die Weste gebrochen ist, dem Ghul den fehlenden Arm, dem Koloss den gesprungenen Reifen, dem Rippenmaul das abgebrochene Horn, dem Speier den fehlenden Flügel, dem Blähling das Loch in der Seite, dem Feuerteufel den abgebrochenen Pfahl)
  if (e.type === 'wraith') n += f.turns * who.span(move);
  return pick(who, r, cam, e.x, e.z, f.yaw, move, n, rx, rz, f.bare || (e.type === 'heavy' && e.hp <= e.maxHp / 2));
}

/** So weit rückt put() ein Bild zur Kamera hin, das unter seinen Fußpunkt reicht (d = so weit ist sie weg) */
export const standing = (F: Frame, d: number): number => Math.max(0, Math.min((Math.max(0, F.h - F.ay - 1) / F.ppu) * TILT_IN, d - 0.7));

/** Stellt das Bild auf: der Fußpunkt steht auf (x, y, z). Was vor den Füßen liegt, rückt es zur Kamera hin. */
export function put(r: Renderer, cam: Camera, q: Look, rx: number, rz: number, x: number, y: number, z: number, light: RGB, tint: RGB, alpha: number, flash: number, glow: number): void {
  const F = q.frame;
  const rect = r.rects[F.name];
  if (!rect) return;
  const k = 1 / F.ppu;
  const side = (F.w / 2 - F.ax) * k * (q.flip ? -1 : 1);
  const vx = cam.x - x,
    vz = cam.z - z;
  const d = Math.hypot(vx, vz) || 1e-3;
  const low = Math.max(0, F.h - F.ay - 1) * k;
  // (wer in der Luft hängt – oder sein Hut –, dessen Bild endet über dem Fußpunkt)
  const high = Math.max(0, F.ay + 1 - F.h) * k;
  const near = standing(F, d);
  const y0 = y + high - (near > 0 ? 0 : low);
  r.world.billboard(rect, rx, rz, x + rx * side + (vx / d) * near, y0, z + rz * side + (vz / d) * near, F.w * k, F.h * k, light, tint, alpha, flash, glow, q.flip);
}

/** Ein Feuerball im Flug: von vorn eine lodernde Kugel, von der Seite zieht er einen Schweif. Er schwebt mit seiner Mitte in (s.x, s.y, s.z). */
export function drawBall(r: Renderer, cam: Camera, s: Shot, time: number, rx: number, rz: number, who: Figur = FEUERTEUFEL): void {
  const { frame: F, flip } = pick(who, r, cam, s.x, s.z, Math.atan2(s.vz, s.vx), 'ball', (Math.floor(time * 13 + s.life * 3) & 3) + (s.face ?? 0) * 4, rx, rz);
  const rect = r.rects[F.name];
  if (!rect) return;
  const k = 1 / F.ppu;
  const side = (F.w / 2 - F.ax) * k * (flip ? -1 : 1);
  r.world.billboard(rect, rx, rz, s.x + rx * side, s.y + (s.rise ?? 0) - (F.h - F.ay) * k, s.z + rz * side, F.w * k, F.h * k, WHITE, WHITE, 1, 0, 0, flip);
}

/** Der Schrei des Klageweibs, wenn er fliegt: ihr eigenes Gesicht, und es sieht dorthin, wohin es will. */
export function drawWail(r: Renderer, cam: Camera, s: Shot, time: number, rx: number, rz: number): void {
  drawBall(r, cam, s, time, rx, rz, KLAGEWEIB);
}

/** Der Fluch eines Fürsten: das Gesicht, das ihn geschrien hat – und es hat Hörner. */
export function drawCurse(r: Renderer, cam: Camera, s: Shot, time: number, rx: number, rz: number): void {
  drawBall(r, cam, s, time, rx, rz, FUERST);
}

/** Die Galle der Unke im Flug: eine Blase, in der sich einer aus ihrer Brut überschlägt. */
export function drawGlob(r: Renderer, cam: Camera, s: Glob, time: number, rx: number, rz: number): void {
  const { frame: F, flip } = pick(UNKE, r, cam, s.x, s.z, Math.atan2(s.vz, s.vx), 'ball', Math.floor(time * 14 + s.tx * 3) & 7, rx, rz);
  const rect = r.rects[F.name];
  if (!rect) return;
  const k = 1 / F.ppu;
  const side = (F.w / 2 - F.ax) * k * (flip ? -1 : 1);
  r.world.billboard(rect, rx, rz, s.x + rx * side, s.y - (F.h - F.ay) * k, s.z + rz * side, F.w * k, F.h * k, WHITE, WHITE, 1, 0, 0, flip);
}

/** Der Haken des Schinders, wenn er fliegt: die Spitze voran, und dabei dreht er sich um sich selbst; der Ring, an dem die Kette hängt, sitzt in (x, y, z). */
export function drawHook(r: Renderer, cam: Camera, x: number, y: number, z: number, vx: number, vz: number, spin: number, rx: number, rz: number, light: RGB): void {
  const { frame: F, flip } = pick(SCHINDER, r, cam, x, z, Math.atan2(vz, vx), 'ball', Math.floor(spin) & 3, rx, rz);
  const rect = r.rects[F.name];
  if (!rect) return;
  const k = 1 / F.ppu;
  const side = (F.w / 2 - F.ax) * k * (flip ? -1 : 1);
  r.world.billboard(rect, rx, rz, x + rx * side, y - (F.h - F.ay) * k, z + rz * side, F.w * k, F.h * k, light, WHITE, 1, 0, 0, flip);
}

/** Wo in der Welt die Hand sitzt, aus der seine Kette läuft: dieselbe, die man gerade zupacken sieht. */
export function chainHand(r: Renderer, cam: Camera, e: Enemy, time: number, rx: number, rz: number): typeof muzzle | null {
  const q = look(r, cam, e, time, rx, rz);
  return q && muzzleOf(cam, q, rx, rz, e.x, e.y, e.z);
}

const muzzle = { x: 0, y: 0, z: 0 };
/** Wo auf dem Schirm die Mündung dieses Bilds sitzt (Ort in der Welt). */
export function muzzleOf(cam: Camera, q: Look, rx: number, rz: number, x: number, y: number, z: number): typeof muzzle {
  const F = q.frame;
  const vx = cam.x - x,
    vz = cam.z - z;
  const d = Math.hypot(vx, vz) || 1e-3;
  const u = ((F.mx - F.ax) / F.ppu) * (q.flip ? -1 : 1);
  const near = Math.min(0.2, d - 0.6);
  muzzle.x = x + rx * u + (vx / d) * near;
  muzzle.y = y + (F.ay - F.my) / F.ppu;
  muzzle.z = z + rz * u + (vz / d) * near;
  return muzzle;
}

const tmpL: [number, number, number] = [1, 1, 1];
/** So viel größer als ein Ghul ist, was von ihm liegen bleibt */
const bulk = (b: Body): number => b.who === FUERST ? 2.3 : b.who === KOLOSS || b.who === SCHINDER ? 1.5 : b.who === BRECHER ? 1.4 : b.who === RIPPENMAUL || b.who === UNKE ? 1.25 : b.who === IRRLICHT ? 0.42 : b.who === WICHT || b.who === FLASCHENTEUFEL ? 0.55 : b.who === FEUERTEUFEL ? 0.8 : b.who === BLUTSCHWINGE ? (b.move === 'todS' ? 1.05 : 0.55) : 1;

/** Farben der Lachen, die kein Blut sind (poolSprite) */
const POOL_INKS: Readonly<Record<string, Parameters<typeof poolSprite>[2]>> = { galle: SLIME, brand: SCORCH, wachs: WAX, traenen: TEARS, traum: DREAMS, laich: BROTH, oel: OIL };

/** Die Lache unter einem Toten: wo ihre Mitte liegt, woraus sie ist und wie groß sie wird – null: unter ihm bleibt es trocken */
export function poolOf(b: Body): { x: number; z: number; of: string; big: number } | null {
  const F = FALLS[b.who.id][b.move]!;
  // (vom Irrlicht bleibt nur dort ein Fleck, wo die Kerze noch brennt: das Wachs läuft an ihm herunter)
  // (und wo ein Wicht sich eingräbt, liegt nur Erde; Wiedergänger und Gerippe haben schon lange kein Blut mehr, und in dem Schemen war nie welches)
  if (!(b.move !== 'hut' && (b.who !== IRRLICHT || F.stone) && !(b.who === WICHT && b.move === 'todK') && b.who !== WIEDERGAENGER && b.who !== GERIPPE && b.who !== SCHEMEN && !(b.who === FUERST && b.move === 'todD') && !((b.who === KLAGEWEIB || b.who === BASILISK || b.who === MARODEUR) && b.move === 'todM') && !(b.who === ALB && (b.move === 'todM' || b.move === 'todS' || b.move === 'todD')))) return null;
  const kind = KINDS[b.face ?? 0];
  const of = b.who === SPEIER || b.who === FLASCHENTEUFEL ? 'galle' : b.who === BLAEHLING || b.who === FEUERTEUFEL ? 'brand' : b.who === IRRLICHT ? 'wachs' : b.who === KLAGEWEIB ? 'traenen' : b.who === ALB ? 'traum' : b.who === UNKE ? 'laich' : b.who === FUERST && kind === 'ash' ? 'brand' : b.who === FUERST && kind === 'tech' ? 'oel' : 'lache';
  return { x: b.x + Math.cos(b.yaw) * F.pool, z: b.z + Math.sin(b.yaw) * F.pool, of, big: b.who === IRRLICHT ? 0.75 : bulk(b) };
}

/** Die Toten und das Blut unter ihnen */
export function drawBodies(r: Renderer, cam: Camera, bodies: Body[], rx: number, rz: number, painted: Readonly<Record<string, number>> | null = null): void {
  // (die Taschenlampe fällt im Shader auf sie, Pixel für Pixel – auf die Lachen nur streifend)
  r.world.lamp = r.lights.spots > 0 ? 1 : 0;
  r.decals.lamp = r.world.lamp / 2;
  for (const b of bodies) {
    const F = FALLS[b.who.id][b.move]!;
    const big = bulk(b);
    const n = stage(F, b.t, b.who.span(b.move)) + (b.face ?? 0) * b.who.span(b.move);
    const end = b.end ?? LIE;
    let alpha = b.t < end ? 1 : Math.max(0, 1 - (b.t - end) / FADE);
    // (in den Arenen liegt der Boden voll, und auf ihm steht, was man sehen muss: direkt vor den Füßen scheint er durch)
    if (b.who === GHUL || b.who === KOLOSS || b.who === RIPPENMAUL || b.who === SPEIER || b.who === BLAEHLING || b.who === IRRLICHT || b.who === HAESCHER || b.who === WICHT || b.who === FEUERTEUFEL || b.who === BLUTSCHWINGE || b.who === WIEDERGAENGER || b.who === SCHINDER || b.who === GLOECKNER || b.who === KLAGEWEIB || b.who === BASILISK || b.who === ALB || b.who === SCHEMEN || b.who === UNKE || b.who === FUERST || b.who === MARODEUR || b.who === FLASCHENTEUFEL || b.who === GERIPPE) alpha *= clamp((Math.hypot(b.x - cam.x, b.z - cam.z) - 0.5) / 1.8, 0.22, 1);
    r.lights.sample(b.x, b.y + 0.25, b.z, tmpL, 0.2, false);
    if (b.who === IRRLICHT && F.stone && !b.rang) {
      // solange seine Kerze noch brennt, steht es in ihrem Schein
      tmpL[0] += 0.05;
      tmpL[1] += 0.1;
      tmpL[2] += 0.13;
    }
    if (b.who === FEUERTEUFEL && F.burn && !b.rang) {
      // ... und er im Schein des Pfahls
      tmpL[0] += 0.18;
      tmpL[1] += 0.09;
      tmpL[2] += 0.03;
    }
    if (b.who === BLUTSCHWINGE) {
      // die Blutschwinge glimmt nach, bis sie kalt ist (lebendig: draw/brood.ts)
      const k = 0.35 + 0.65 * Math.max(0, 1 - b.t);
      tmpL[0] += 0.26 * k;
      tmpL[1] += 0.1 * k;
      tmpL[2] += 0.15 * k;
    }
    if (b.who === WIEDERGAENGER) {
      // kaltes Eisen in dunklen Grüften: solange das Licht noch entweicht, hebt es ihn vom Boden ab
      const k = 0.4 + 0.6 * Math.max(0, 1 - b.t * 0.8);
      tmpL[0] += 0.08 * k;
      tmpL[1] += 0.14 * k;
      tmpL[2] += 0.11 * k;
    }
    if (b.who === GLOECKNER) {
      // graue Wolle und Bretter auf dunklem Pflaster: ein Rest vom Schimmer seiner Bronze (lebendig: draw/brood.ts)
      const k = 0.4 + 0.6 * Math.max(0, 1 - b.t * 0.8);
      tmpL[0] += 0.13 * k;
      tmpL[1] += 0.105 * k;
      tmpL[2] += 0.075 * k;
    }
    if (b.who === KLAGEWEIB && b.move !== 'hut') {
      // sie leuchtet nach, bis die letzte Träne kalt ist – und eine Pfütze aus Tränen bleibt hell
      const wet = b.move === 'todS' || b.move === 'todM';
      const k = wet ? 0.8 : 0.35 + 0.65 * Math.max(0, 1 - b.t * 0.7);
      tmpL[0] += 0.12 * k;
      tmpL[1] += 0.16 * k;
      tmpL[2] += 0.25 * k;
    }
    if (b.who === BASILISK && b.move !== 'hut') {
      // die Schuppen glimmen nach, bis er kalt ist (Stein nimmt das Licht an, das da ist)
      const k = b.move === 'todM' ? 0.5 : 0.4 + 0.6 * Math.max(0, 1 - b.t * 0.8);
      tmpL[0] += 0.16 * k;
      tmpL[1] += 0.1 * k;
      tmpL[2] += 0.09 * k;
    }
    if (b.who === ALB) {
      // violette Haut und schwarzes Tuch auf dunklem Stein: ein Rest vom Sternenlicht – und der Himmel, in den er gefallen ist, leuchtet, bis er sich schließt
      const k = b.move === 'hut' ? 0.3 : b.move === 'todS' ? 1 : 0.45 + 0.55 * Math.max(0, 1 - b.t * 0.7);
      tmpL[0] += 0.17 * k;
      tmpL[1] += 0.17 * k;
      tmpL[2] += 0.25 * k;
    }
    if (b.who === SCHEMEN) {
      // das Licht, das ihn getragen hat, geht langsam aus
      const k = 0.45 + 0.55 * Math.max(0, 1 - b.t * 0.6);
      tmpL[0] += 0.15 * k;
      tmpL[1] += 0.17 * k;
      tmpL[2] += 0.24 * k;
    }
    if (b.who === UNKE) {
      // Schlamm auf dunklem Pflaster: ein Rest von dem Licht, das in ihr stand (lebendig: draw/brood.ts)
      const k = 0.4 + 0.6 * Math.max(0, 1 - b.t * 0.7);
      tmpL[0] += 0.14 * k;
      tmpL[1] += 0.17 * k;
      tmpL[2] += 0.12 * k;
    }
    if (b.who === MARODEUR || b.who === FLASCHENTEUFEL) {
      // Eisen, Leder und nasses Fell auf dunklem Pflaster: ein Rest vom Schein des Spiritus (lebendig: draw/brood.ts)
      const k = 0.45 + 0.55 * Math.max(0, 1 - b.t * 0.6);
      tmpL[0] += 0.15 * k;
      tmpL[1] += 0.15 * k;
      tmpL[2] += 0.12 * k;
    }
    if (b.who === GERIPPE) {
      // bleiche Knochen: man soll sie einzeln liegen sehen
      const k = 0.5 + 0.5 * Math.max(0, 1 - b.t * 0.6);
      tmpL[0] += 0.13 * k;
      tmpL[1] += 0.12 * k;
      tmpL[2] += 0.1 * k;
    }
    if (b.who === FUERST) {
      // ein Rest seiner Glut (lebendig: draw/brood.ts)
      const k = 0.5 + 0.5 * Math.max(0, 1 - b.t * 0.3);
      tmpL[0] += 0.17 * k;
      tmpL[1] += 0.14 * k;
      tmpL[2] += 0.16 * k;
    }
    calm(tmpL);
    const hat = b.move === 'hut';
    // (was der Boden schon als Farbe trägt, braucht kein Bild mehr: gore/gore.ts)
    const lake = b.down ? poolOf(b) : null;
    if (lake && !(painted && lake.of in painted)) {
      // die Lache wächst erst schnell, dann immer langsamer
      const k = 1 - Math.exp(-(b.t - F.hit / F.fps) * 0.7);
      const pool = poolSprite(r, Math.floor(b.seed * 7) % 2, POOL_INKS[lake.of], lake.of);
      if (pool) r.decals.floorQuad(pool, lake.x, b.y + 0.016, lake.z, (0.25 + 1.05 * k) * lake.big, b.seed, tmpL, WHITE, alpha, 0);
    }
    // (der Hut landet ein Stück hinter der Stelle, an der er aufflog)
    if (hat && b.who !== WIEDERGAENGER) {
      const k = (b.who === KOLOSS || b.who === SCHINDER ? 0.6 : b.who === SPEIER ? 0.31 : 0.42) * Math.min(1, (b.t * F.fps) / F.hit);
      r.shadows.floorDisc(b.x - Math.cos(b.yaw) * k, b.y + 0.01, b.z - Math.sin(b.yaw) * k, 0.17, 0, 0, 0, 0.4 * alpha);
    } else r.shadows.floorDisc(b.x, (b.down ? b.y : (b.floor ?? b.y)) + 0.01, b.z, (b.down ? 0.5 : 0.4) * big, 0, 0, 0, (b.down ? 0.5 : 0.55) * alpha);
    put(r, cam, pick(b.who, r, cam, b.x, b.z, b.yaw, b.move, n, rx, rz, b.worn), rx, rz, b.x, b.y, b.z, tmpL, WHITE, alpha, 0.3 * Math.max(0, 1 - b.t * 9), 0);
  }
  r.world.lamp = r.decals.lamp = 0;
}

/** Im Zoo gehören diese Bewegungen zusammen: was darauf folgt und nach wie vielen Sekunden */
const CHAIN: Record<string, Partial<Record<MoveName, [MoveName, number][]>>> = {
  sl: { hoch: [['hoch', 0.3], ['hieb', 0.45], ['bereit', 0.8]], quer: [['quer', 0.3], ['schwung', 0.45], ['bereit', 0.8]] },
  sd: { hoch: [['hoch', 0.34], ['hieb', 0.55], ['bereit', 0.9]], feuer: [['zielen', 0.9], ['feuer', KICK.sd], ['laden', 1.75], ['bereit', 0.7]] },
  gd: { laden: [['laden', 1.4], ['bereit', 0.8]], rolle: [['rolle', 0.56], ['bereit', 0.7]], feuer: [['zielen', 0.55], ['feuer', 1.26], ['laden', 1.4], ['bereit', 0.5]] },
  br: { hoch: [['hoch', 0.5], ['hieb', 0.6], ['bereit', 0.9]], feuer: [['zielen', 0.75], ['feuer', KICK.br], ['laden', 0.6], ['bereit', 0.8]] },
  gh: { hoch: [['hoch', 0.24], ['hieb', 0.4], ['bereit', 0.7]], quer: [['quer', 0.24], ['schwung', 0.4], ['bereit', 0.7]] },
  ko: { hoch: [['hoch', 0.5], ['hieb', 0.65], ['bereit', 0.9]], quer: [['quer', 0.5], ['schwung', 0.65], ['bereit', 0.9]] },
  rm: { hoch: [['hoch', 0.36], ['hieb', 0.55], ['bereit', 0.8]], quer: [['quer', 0.36], ['schwung', 0.55], ['bereit', 0.8]], feuer: [['zielen', MAW_OPEN], ['feuer', 0.85], ['bereit', 0.8]], wuergen: [['zielen', 0.7], ['wuergen', 1.5], ['bereit', 0.8]] },
  sp: { feuer: [['zielen', 0.5], ['feuer', 0.3], ['bereit', 0.8]] },
  bl: { zielen: [['zielen', 0.7], ['bereit', 0.7]] },
  ir: { zielen: [['zielen', 0.6], ['bereit', 0.7]] },
  ha: { hoch: [['hoch', 0.45], ['hieb', 1.05], ['bereit', 0.8]] },
  wi: { hoch: [['hoch', 0.2], ['hieb', 0.5], ['bereit', 0.8]] },
  ft: { feuer: [['zielen', 0.55], ['feuer', 0.6], ['bereit', 1.1]], quer: [['quer', 0.55], ['schwung', 0.6], ['bereit', 1.1]] },
  bs: { zielen: [['zielen', 0.6], ['sturz', 0.8], ['bereit', 0.8]], quer: [['quer', 0.6], ['krallen', 0.8], ['bereit', 0.8]] },
  wg: { hoch: [['hoch', 0.3], ['hieb', 0.45], ['bereit', 0.8]], quer: [['quer', 0.3], ['schwung', 0.45], ['bereit', 0.8]], maehen: [['maehen', 0.75], ['bereit', 0.8]] },
  si: {
    hoch: [['hoch', 0.45], ['hieb', 0.6], ['bereit', 0.6], ['quer', 0.45], ['schwung', 0.6], ['bereit', 0.6]],
    maehen: [['maehen', 1.05], ['bereit', 0.9]],
    schleuder: [['schleuder', 0.6], ['drehung', HAMMER], ['wurf', 0.5], ['ziehen', 1.3], ['einholen', 0.5], ['bereit', 0.8]],
    sitz: [['sitz', 1], ['bereit', 0.8]],
  },
  gn: { hoch: [['hoch', 0.8], ['hieb', 0.5], ['bereit', 1]], quer: [['quer', 0.8], ['schwung', 0.5], ['bereit', 1]] },
  kw: { hoch: [['hoch', 0.8], ['hieb', 0.5], ['bereit', 1]], quer: [['quer', 0.8], ['schwung', 0.5], ['bereit', 1]] },
  ba: { hoch: [['hoch', 1.4], ['hieb', 0.6], ['bereit', 1]], quer: [['quer', 1.4], ['schwung', 0.6], ['bereit', 1]] },
  al: { hoch: [['hoch', 0.5], ['hieb', 0.7], ['bereit', 1]], quer: [['quer', 0.5], ['schwung', 0.7], ['bereit', 1]] },
  sc: { hoch: [['hoch', 0.55], ['hieb', 0.55], ['bereit', 0.9]], quer: [['quer', 0.55], ['schwung', 0.55], ['bereit', 0.9]] },
  un: { hoch: [['hoch', 0.7], ['hieb', 0.5], ['bereit', 0.9]], quer: [['quer', 0.7], ['schwung', 0.5], ['bereit', 0.9]] },
};

/** Im Zoo (?zoo=schuetze, schlaeger, soeldner, gardist, brecher, ghul, koloss, rippenmaul, speier, blaehling, irrlicht, haescher, wicht, feuerteufel, blutschwinge, wiedergaenger, schinder, gloeckner, klageweib, basilisk, alb, schemen, unke, fuerst, marodeur, flaschenteufel, gerippe): führt eine Bewegung in Schleife vor und dreht sich dabei langsam. */
function parade(who: Figur, r: Renderer, cam: Camera, e: Enemy, f: Figure, time: number, rx: number, rz: number): Look {
  const m = f.demo as MoveName;
  const toCam = Math.atan2(cam.z - e.z, cam.x - e.x);
  const spin = toCam + (who.dirs(m) === 3 ? 0 : time * 0.5);
  // (Söldner, Brecher, Ghul, Koloss, Rippenmaul, Speier, Blähling, Häscher, Feuerteufel, Wiedergänger, Schinder, Glöckner, Klageweib, Basilisk, Alb, Schemen und Unke sind die halbe Zeit angeschlagen, der Wicht ebenso lang einäugig)
  const worn = (who === BRECHER || who === SOELDNER || who === GHUL || who === KOLOSS || who === RIPPENMAUL || who === SPEIER || who === BLAEHLING || who === HAESCHER || who === WICHT || who === FEUERTEUFEL || who === BLUTSCHWINGE || who === WIEDERGAENGER || who === SCHINDER || who === GLOECKNER || who === KLAGEWEIB || who === BASILISK || who === ALB || who === SCHEMEN || who === UNKE) && m !== 'wache' && m !== 'gehen' && Math.floor((time + e.seed) / 4.4) % 2 === 1;
  const show = (move: MoveName, n: number, yaw = spin): Look => pick(who, r, cam, e.x, e.z, yaw, move, n, rx, rz, worn);
  if (who === MARODEUR || who === FLASCHENTEUFEL) {
    // (einer nach dem anderen: zwei Marodeure, drei Teufel; angeschlagen ist der Marodeur die halbe Zeit)
    const D = FALLS[who.id][m];
    const q = stand(who, e, m, time, D ? (t) => stage(D, t, who.span(m)) : null);
    const bare = who === MARODEUR && m !== 'wache' && m !== 'hut' && Math.floor((time + e.seed * 4) / 9.2) % 2 === 1;
    return pick(who, r, cam, e.x, e.z, D ? toCam : spin, q.move, q.n + turnOf(who, e, time) * who.span(q.move), rx, rz, bare);
  }
  if (who === GERIPPE) {
    // (die halbe Zeit sind Kiefer und Fleisch schon herunter; die Rolle sieht man von der Seite)
    const D = FALLS.kn[m];
    const q = display(e, m, time, D ? (t) => stage(D, t, who.span(m)) : null);
    return pick(who, r, cam, e.x, e.z, D ? toCam + 0.5 : m === 'rolle' ? toCam + Math.PI / 2 : spin, q.move, q.n, rx, rz, m !== 'wache' && m !== 'hut' && Math.floor((time + e.seed * 4) / 8.8) % 2 === 1);
  }
  if (who === GLOECKNER && (m === 'hoch' || m === 'quer' || m === 'taumel')) {
    // (am Seil läutet er mit Dach, mit dem Klöppel ohne; und die Glocke fällt ihm nur auf den Kopf, wenn das Dach weg ist)
    const c = (time + e.seed) % (m === 'taumel' ? 2.2 : 2.3),
      bare = m !== 'hoch';
    const [move, n]: [MoveName, number] =
      m === 'taumel' ? (c < STUCK ? ['taumel', Math.floor((c / STUCK) * 8)] : ['rennen', Math.floor(time * 12.6) & 7])
      : c < 0.8 ? [m, step(who, m, c)]
      : c < 1.3 ? [bare ? 'schwung' : 'hieb', step(who, bare ? 'schwung' : 'hieb', c - 0.8)]
      : ['bereit', Math.floor(c * 5) & 3];
    return pick(who, r, cam, e.x, e.z, spin, move, n, rx, rz, bare);
  }
  if (who === KLAGEWEIB && (m === 'taumel' || m === 'wirbel')) {
    // (ihr Gesicht verbirgt sie nur ohne Schleier; der Totentanz geht einmal herum, dann treibt sie weiter)
    const c = (time + e.seed) % 2.2;
    if (m === 'taumel') return pick(who, r, cam, e.x, e.z, spin, c < BARED ? m : 'gehen', c < BARED ? Math.floor((c / BARED) * 8) : Math.floor(time * 8) & 7, rx, rz, true);
    const k = c / WHIRL;
    return k < 1 ? show(m, Math.floor(k * 8), toCam + TURN * k * k * (3 - 2 * k)) : show('gehen', Math.floor(time * 8) & 7, toCam);
  }
  if (who === BASILISK && (m === 'taumel' || m === 'toben' || m === 'wirbel')) {
    // (die Klappen schlagen ihm nur zu, solange er welche hat; danach wiegt er sich, bis es von vorn losgeht)
    const c = (time + e.seed) % 2,
      len = m === 'taumel' ? 0.6 : m === 'toben' ? FREED : WHIRL,
      k = c / len;
    const sways = Math.floor(time * 5) & 3;
    if (m === 'wirbel') return k < 1 ? show(m, Math.floor(k * 8), toCam + TURN * k * k * (3 - 2 * k)) : show('bereit', sways, toCam);
    return pick(who, r, cam, e.x, e.z, spin, k < 1 ? m : 'bereit', k < 1 ? Math.floor(k * 8) : sways, rx, rz, m === 'toben');
  }
  if (who === ALB && (m === 'taumel' || m === 'toben' || m === 'wirbel' || m === 'maehen')) {
    // (die Mütze fliegt ihm nur einmal weg; hat er sich eingewickelt, schleicht er weiter; von unten schlägt er erst nach einer halben Sekunde)
    const c = (time + e.seed) % 2,
      k = c / (m === 'toben' ? HATLESS : WHIRL);
    if (m === 'taumel') return show(m, Math.floor(time * 7) & 7);
    if (m === 'maehen') return c < 0.5 ? show(m, Math.min(7, step(who, 'hoch', c)), toCam) : c < 1.2 ? show(m, 8 + step(who, m, c - 0.5), toCam) : show('bereit', Math.floor(c * 6) & 3, toCam);
    if (m === 'wirbel') return k < 1 ? show(m, Math.floor(k * 8), toCam + TURN * k * k * (3 - 2 * k)) : show('gehen', Math.floor(c * 16) & 7, toCam);
    return pick(who, r, cam, e.x, e.z, spin, k < 1 ? m : 'rennen', k < 1 ? Math.floor(k * 8) : Math.floor(time * 13) & 7, rx, rz, true);
  }
  if (who === SCHEMEN) {
    // (er zeigt der Reihe nach alle drei Gesichter; im Walzer dreht sich nur der Leib, und nach dem Auflösen setzt er sich wieder zusammen)
    const seen = (move: MoveName, n: number, yaw = toCam, bare = worn): Look => pick(who, r, cam, e.x, e.z, yaw, move, n + (Math.floor((time + e.seed * 4) / 3.4) % who.faces) * who.span(move), rx, rz, bare);
    const c = (time + e.seed) % 2;
    const D = FALLS.sc[m];
    if (D) return seen(m, stage(D, (time + e.seed * 4) % 3.4, who.span(m)));
    if (m === 'gehen') return seen(m, facing(toCam, spin) * 8 + (Math.floor(time * BARS * 8) & 7), spin);
    if (m === 'rennen') return seen(m, Math.floor(time * 13) & 7, spin);
    if (m === 'wache') return seen(m, [0, 1, 2, 3, 0, 1, 2, 3, 4, 4, 5, 5][Math.floor(time * 5) % 12], spin);
    if (m === 'taumel') return seen(m, Math.floor(time * 7) & 7);
    if (m === 'zerfall') return c < 0.5 ? seen('bereit', Math.floor(c * 6) & 3) : c < 0.8 ? seen(m, Math.min(7, Math.floor((c - 0.5) * 27))) : c < 1.1 ? seen('aufstehen', Math.min(7, Math.floor((c - 0.8) * 27))) : seen('bereit', Math.floor(c * 6) & 3);
    if (m === 'toben') return c < CRACKED ? seen(m, Math.floor((c / CRACKED) * 8), toCam, true) : seen('rennen', Math.floor(time * 13) & 7, toCam, true);
    if (m === 'maehen') return c < 0.55 ? seen(m, step(who, 'hoch', c)) : c < 1.1 ? seen(m, 8 + step(who, m, c - 0.55)) : seen('bereit', Math.floor(c * 6) & 3);
    if (m === 'treffer') return c % 0.8 > 0.3 ? seen('bereit', 0) : seen(m, (Math.floor(c / 0.8) % 3) * 2 + (c % 0.8 > 0.15 ? 1 : 0));
    if (m === 'bereit') return seen(m, Math.floor(time * 5) & 3, spin);
    let at = (time + e.seed) % 2;
    const aslant = toCam + ((m === 'hoch' ? 1 : -1) * ASLANT * Math.PI) / 180;
    for (const [move, len] of CHAIN.sc[m] ?? []) {
      if (at < len) return seen(move, move === 'bereit' ? Math.floor(at * 6) & 3 : step(who, move, at), move === 'bereit' ? toCam : aslant);
      at -= len;
    }
    return seen('bereit', 0);
  }
  if (who === UNKE && (m === 'taumel' || m === 'toben' || m === 'maehen' || m === 'bereit')) {
    // (die Krone reißt ihr nur einmal ab, dann hüpft sie weiter; speit die Brut, kehrt sie einem den Rücken zu)
    const c = (time + e.seed) % 2;
    if (m === 'taumel') return show(m, Math.floor(time * 6) & 7);
    if (m === 'bereit') return show(m, Math.floor(time * 4) & 3);
    if (m === 'toben') return pick(who, r, cam, e.x, e.z, toCam, c < SHED ? m : 'rennen', Math.floor(c < SHED ? (c / SHED) * 8 : time * 10) & 7, rx, rz, true);
    return c < 0.7 ? show(m, Math.min(7, step(who, 'hoch', c)), toCam + Math.PI) : c < 1.2 ? show(m, 8 + step(who, m, c - 0.7), toCam + Math.PI) : show('bereit', Math.floor(c * 6) & 3, toCam + Math.PI);
  }
  if (who === FUERST) {
    // (alle neun, einer nach dem andern; angeschlagen ist jeder zweite. Was zusammengehört, läuft zusammen: ausholen und loslassen, verschwinden und
    // wiederkommen)
    const turn = 4,
      at = time + e.seed * 6,
      c = at % turn,
      nth = Math.floor(at / turn) % who.faces;
    const seen = (move: MoveName, n: number, yaw = toCam, bare = Math.floor(at / turn) % 2 === 1): Look => pick(who, r, cam, e.x, e.z, yaw, move, Math.max(0, Math.min(who.span(move) - 1, Math.floor(n))) + nth * who.span(move), rx, rz, bare);
    const D = FALLS.fu[m];
    if (D) return seen(m, stage(D, c, who.span(m)), toCam, m !== 'hut' && nth % 2 === 1);
    if (m === 'haufen') return c < 1.3 ? seen(m, (c / 1.3) * 18, toCam, false) : seen('wache', (c * 5) % 4, toCam, false);
    if (m === 'zerfall') return c < 1 ? seen('wache', c * 5) : c < 1.32 ? seen(m, (c - 1) * 25) : c < 1.82 ? seen('aufstehen', (c - 1.32) * 20) : seen('wache', (c * 5) % 4);
    if (m === 'toben') return c < RAGING ? seen(m, (c / RAGING) * 12, toCam, true) : seen('rennen', (time * 8) % 8, toCam, true);
    if (m === 'treffer') return c % 0.8 > 0.3 ? seen('bereit', 0) : seen(m, (Math.floor(c / 0.8) % 3) * 2 + (c % 0.8 > 0.15 ? 1 : 0));
    const cast = WIND.indexOf(m);
    if (cast >= 0) {
      const q = c % 2,
        ends: MoveName = m === 'hoch' ? 'hieb' : m === 'quer' ? 'schwung' : m;
      let n = 0;
      while (n < WINDS.length && q / 0.7 >= WINDS[n]) n++;
      if (q < 0.7) return seen(m, n > 5 ? 6 + (Math.floor(time * 22) & 1) : n);
      if (q < 1.3) return seen(ends, ends === m ? 8 + (q - 0.7) * 13 : (q - 0.7) * 13);
      return seen('bereit', (q * 5) % 4);
    }
    if (m === 'wache') return seen(m, [0, 1, 2, 3, 0, 1, 2, 3, 4, 4, 4, 0, 5, 5, 5][Math.floor(time * 4) % 15], spin);
    return seen(m, (Math.floor(time * (m === 'bereit' ? 4 : 8)) & (m === 'bereit' ? 3 : 7)) + ((m === 'seit' || m === 'flucht') && c > turn / 2 ? 8 : 0), spin);
  }
  const chain = CHAIN[who.id]?.[m];
  if (chain && who === SCHINDER) {
    // (was bei ihm kreist, zieht und sitzt, läuft wie im Spiel; zum Wurf dreht er sich einmal ganz herum)
    let c = (time + e.seed) % chain.reduce((a, l) => a + l[1], 0);
    for (const [move, len] of chain) {
      if (c >= len) {
        c -= len;
        continue;
      }
      const k = c / len;
      const n = move === 'schleuder' ? Math.floor(c * ORBITS * 8) & 7 : move === 'ziehen' ? Math.floor(c * HANDS * 8) & 7 : move === 'einholen' ? Math.floor(c * HANDS_FREE * 6) % 6 : move === 'drehung' || move === 'sitz' ? Math.floor(k * who.length(move)) : move === 'bereit' ? Math.floor(c * 5) & 3 : step(who, move, c);
      return show(move, n, m === 'schleuder' ? toCam + (move === 'drehung' ? TURN * k * (0.6 + 0.4 * k) : 0) : spin);
    }
  }
  if (chain) {
    let c = (time + e.seed) % chain.reduce((a, l) => a + l[1], 0);
    for (const [move, len] of chain) {
      if (c < len) return show(move, move === 'bereit' ? (who === FEUERTEUFEL ? juggling(time, e.seed) : Math.floor(c * 2) & 1) : who === GARDIST && move === 'feuer' ? (Math.floor(c / 0.12) & 7) * 2 + (Math.floor(c / 0.07) & 1) : step(who, move, c), move === 'rolle' ? toCam + Math.PI / 2 : spin);
      c -= len;
    }
  }
  let n: number;
  if (who === WIEDERGAENGER && m === 'zerfall') {
    // er zerfällt, liegt, regt sich, steht wieder auf – und hat den Kopf in der Hand
    const c = (time + e.seed) % 5.4;
    const rise = c - DOWN_TIME;
    if (rise < 0) return pick(who, r, cam, e.x, e.z, spin, c < CRUMBLE ? m : 'haufen', c < CRUMBLE ? Math.floor((c / CRUMBLE) * who.length(m)) : rise < -DOWN_STIR ? Math.floor(time * 2.6) & 3 : 4 + (Math.floor(time * 20) & 7), rx, rz);
    if (rise < 0.55) return pick(who, r, cam, e.x, e.z, spin, 'aufstehen', Math.floor((rise / 0.55) * who.length('aufstehen')), rx, rz, true);
    return pick(who, r, cam, e.x, e.z, spin, 'toben', Math.floor(time * 11) & 7, rx, rz, true);
  }
  const D = FALLS[who.id][m];
  if (D) {
    n = stage(D, (time + e.seed) % (D.burn ? 4.6 : 3.4), who.length(m));
    // (nur wem die Glocke auf dem Kopf sitzt, dem zerspringt sie dort)
    return pick(who, r, cam, e.x, e.z, spin, m, n, rx, rz, who === GLOECKNER && m === 'todD');
  }
  if ((who === SPEIER || who === IRRLICHT) && m !== 'treffer') {
    // (seine Flügel schlagen auch auf Wache, ebenso das Rückgrat des Irrlichts; zur Seite legt er sich mal nach links, mal nach rechts)
    n = Math.floor(time * (who === IRRLICHT ? FLIT : BEAT) * 8) & 7;
    const c = (time + e.seed) % 6;
    return show(m, m === 'seit' ? n + (c < 3 ? 0 : 8) : m !== 'wache' ? n : c > 4.8 ? (c > 5.4 ? 5 : 4) : n >> 1);
  }
  if (who === BLUTSCHWINGE && m !== 'treffer') {
    // (die Flügel schlagen immer; in der Kurve hat sie ihn mal links, mal rechts)
    const c = (time + e.seed) % 6;
    if (m === 'wirbel') return c % 1.5 < ROLL ? show(m, Math.floor(((c % 1.5) / ROLL) * 8)) : show('rennen', Math.floor(time * FLAP * 8) & 7);
    n = Math.floor(time * (m === 'flucht' ? FLAP_HARD : m === 'taumel' ? FLAP_LOST : FLAP) * 8) & 7;
    return show(m, m === 'seit' ? n + (c < 3 ? 0 : 8) : m !== 'wache' ? n : c > 4.8 ? (c > 5.4 ? 5 : 4) : n >> 1);
  }
  if (m === 'feuer') {
    // anlegen, drei Schuss, absetzen
    const c = (time + e.seed) % 2.2;
    if (c < 0.6) return show('zielen', c < 0.1 ? 0 : c < 0.22 ? 1 : c < 0.4 ? 2 : 3);
    if (c > 1.45) return show('bereit', Math.floor(c * 2) & 1);
    const s = c - 0.6;
    n = s < 0.33 ? (s % 0.11 < 0.065 ? Math.floor(s / 0.11) : 3) : s < 0.5 ? 3 : 4;
  } else if (m === 'treffer') {
    const c = ((time + e.seed) % 2.4) / 0.8;
    const k = Math.floor(c),
      q = (c - k) * 0.8;
    return q > 0.3 ? show('bereit', 0, toCam) : show(m, k * 2 + (q > 0.15 ? 1 : 0), toCam);
  } else if (m === 'wache') n = [0, 1, 2, 3, 0, 1, 2, 3, 4, 4, 4, 0, 5, 5, 5, 0][Math.floor(time * 2.6) & 15];
  else if (who === KLAGEWEIB) n = Math.floor(time * 8) & (m === 'bereit' ? 3 : 7);
  else if ((who === BASILISK || who === ALB) && m === 'bereit') n = Math.floor(time * 5) & 3;
  else n = Math.floor(time * (m === 'rennen' ? (who === BRECHER ? 9 : who === KOLOSS || who === BLAEHLING || who === SCHINDER || who === UNKE ? 10 : who === SOELDNER ? 13.5 : 12.6) : m === 'gehen' ? 10 : 14)) & 7;
  // (der Häscher sieht im Traben mal nach rechts, mal nach links)
  if ((who === HAESCHER || who === FEUERTEUFEL || who === WIEDERGAENGER || who === SCHINDER || who === GLOECKNER || who === KLAGEWEIB || who === BASILISK || who === ALB || who === UNKE) && (m === 'seit' || m === 'flucht')) n += (time + e.seed) % 6 < 3 ? 0 : 8;
  if (m === 'wirbel' && (who === WIEDERGAENGER || who === SCHINDER)) {
    // (einmal herum – der Wiedergänger links, der Schinder rechts –, dann geht es weiter)
    const c = (time + e.seed) % 1.7,
      k = clamp(c / WHIRL, 0, 1);
    return k >= 1 ? show(worn && who === WIEDERGAENGER ? 'toben' : 'rennen', n, toCam) : show(m, Math.floor(k * who.length(m)), toCam + (who === SCHINDER ? TURN : -TURN) * k * k * (3 - 2 * k));
  }
  if (m === 'wirbel') {
    // (der Drehsprung: zweimal herum, dann steht er kurz da)
    const c = (time + e.seed) % 1.7,
      k = clamp(c / WHIRL, 0, 1);
    return k >= 1 ? show('bereit', juggling(time, e.seed), toCam) : show(m, Math.floor(k * who.length(m)), toCam + 2 * TURN * k * k * (3 - 2 * k));
  }
  return show(m, n);
}
