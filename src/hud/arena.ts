// Was in Titel, Menüs, Anzeige und Radar von den Arenen handelt: Kniffe, Karte der Arena, Segen, Seelenschale, Fürst, Rufserie,
// Pakt – und auf dem Radar die Brutpforten. Was sie im Ablauf ausmacht, steht in game/rules/rules.ts.
import { CANDLE, SOUL } from '../game/common';
import { CORES } from '../game/data/arms';
import { WAFFEN } from '../game/data/arsenal';
import { GOLD } from '../game/data/enemies';
import { PACTS } from '../game/data/pacts';
import { PERKS } from '../game/data/perks';
import { CALL_HOLD, CALL_LEAD, LORD } from '../game/data/waves';
import { RIFT } from '../game/ai/rifts';
import { GELD } from '../game/turm/kasse';
import { MOON, OPEN } from '../game/weapons/relic';
import type { Game } from '../game/game';
import type { RGB } from '../gfx/renderer';
import type { Ui } from '../hud';
import type { Frame } from './frame';
import { radarMunition } from './arsenal';
import { radarVials } from './relic';
import { BLOOD, CYAN, DIM, INK, inked, LAV, radarSpot, YELLOW } from './kit';

const at = { x: 0, y: 0 };
/** So lange steht zu Beginn einer Welle da, welche es für die nächste Arena braucht (s) */
const GOAL_TIME = 6;

/** Seine Leiste, solange alles an ihm abprallt */
const PROOF: RGB = [0.2, 0.62, 0.95];

/** Der Fürst: Name und Lebensleiste; im letzten Akt gerät er in Raserei */
function bossBar({ r, g, ui, W, cx }: Frame, y: number): void {
  const hud = r.hud;
  const boss = g.boss!;
  const k = Math.max(0, boss.hp / boss.maxHp) * (boss.state === 0 ? Math.min(1, boss.t / Math.max(0.01, boss.spawnT)) : 1);
  const raging = g.lord.rages(boss);
  const fw = W >= 380 ? 150 : 118;
  const fx0 = Math.round(cx - fw / 2);
  const bc = g.lord.col;
  const fc: RGB = raging ? (Math.floor(ui.clock * 8) & 1 ? BLOOD : [1, 0.6, 0.5]) : bc;
  hud.text(g.lord.name, cx, y - 1, 1, raging ? BLOOD : bc, 0.5, 0.4);
  y += 9;
  hud.fill(fx0 - 1, y - 1, fw + 2, 6, INK);
  hud.fill(fx0, y, fw, 4, [0.16, 0.05, 0.14]);
  // (zwischen zwei Akten prallt alles an ihm ab: Dann ist sie so blau wie ein Schild)
  if (k > 0) hud.fill(fx0, y, Math.max(1, Math.round(fw * k)), 4, boss.proof > 0 ? PROOF : fc, boss.proof > 0 ? 0.15 : 0.5 + boss.flash * 0.5);
  // am Ende jedes Aktes steht eine Marke
  for (let i = 1; i < LORD.acts; i++) hud.fill(fx0 + Math.round((fw * i) / LORD.acts), y, 1, 4, INK);
}

/** Kniffe zum Relikt ... */
const relikt = (ui: Ui): [string, RGB][] => [
  ['KILLS HEAT YOUR RELIC: HOTTER, BIGGER, FASTER', MOON],
  ['WHEN THE KILLING STOPS, IT COOLS DOWN AND DROPS TIER BY TIER', CORES.burn.col],
  ['TIER III UNLOCKS AFTER WAVE ' + OPEN[2] + ', TIER IV AFTER THE FIRST LORD', YELLOW],
  ['AFTER EVERY WAVE, TWO CORES AT THE ALTAR - ONE SHAPES YOUR RELIC', CORES.arc.col],
  ['ONE BOON COMPLETES EACH CORE: BLAST PLUS HEAVY METAL MAKES A MORTAR', CORES.blast.col],
  ['THE EVIL TWIN PUTS A SECOND ONE IN YOUR LEFT HAND', PERKS.twin.col],
  [ui.touch || ui.pad ? 'EMPTY MAGAZINE? IT RELOADS ITSELF - THE DEAD DROP VIALS' : 'R RELOADS - THE DEAD DROP VIALS', LAV],
];
/** ... und zu den klassischen Waffen */
const klassisch = (ui: Ui): [string, RGB][] => [
  ['THE PISTOL NEVER RUNS DRY - EVERY OTHER GUN EATS AMMO', WAFFEN.pistole.col],
  ['WHOEVER THE MACHETE FELLS DROPS THREE TIMES THE AMMO', WAFFEN.machete.col],
  ['TWO SLASHES FOR ALL BEFORE YOU, THE THIRD FROM ABOVE FOR ONE: IT SPLITS SHIELDS', WAFFEN.machete.col],
  ['NEW WEAPONS HOVER ABOVE THE ALTAR WHEN A WAVE IS CRUSHED', YELLOW],
  ['THE SHOTGUN LOADS SHELL BY SHELL: PULL THE TRIGGER AND IT STOPS', WAFFEN.flinte.col],
  ['UP CLOSE THE FULL BLAST HITS - FAR AWAY JUST A FEW PELLETS', WAFFEN.flinte.col],
  ['DUM-DUM ROUNDS TEAR FLESH: HIT ONCE, AND THEY BLEED OUT ON THEIR OWN', WAFFEN.dumdum.col],
  ['EXPLOSIVE SLUGS STICK FIRST: THE VICTIM FLIES TO HIS FRIENDS - THEN IT BLOWS', WAFFEN.spreng.col],
  ['SUPER SHELLS CLEAR EVERYTHING WITHIN TWO STEPS - BEYOND THAT, ALMOST NOTHING', WAFFEN.superschrot.col],
  [ui.touch ? 'A BUTTON SWITCHES AMMO ONCE YOU HAVE SPECIAL ROUNDS' : ui.pad ? 'D-PAD UP OR DOWN SWITCHES AMMO' : "T SWITCHES AMMO - OR PRESS THE WEAPON'S NUMBER AGAIN", LAV],
  [ui.touch ? 'THE RIGHT BUTTON DOES SOMETHING ELSE WITH EVERY WEAPON' : ui.pad ? 'LT DOES SOMETHING ELSE WITH EVERY WEAPON' : 'RIGHT-CLICK DOES SOMETHING ELSE WITH EVERY WEAPON', LAV],
  ['SET OFF THE GRENADES YOURSELF: WAIT UNTIL THEY ALL STAND ON TOP', WAFFEN.granatwerfer.col],
  ['BURST THE PLASMA ORB RIGHT IN THEIR MIDST, NOT AGAINST THE WALL', WAFFEN.plasma.col],
  ['THROW THE MACHETE AND IT RETURNS - CUTTING ALL THE WAY BACK', WAFFEN.machete.col],
  ['HOLD ALT-FIRE AND TAKE YOUR TIME: THE PISTOL HITS THREE TIMES AS HARD', WAFFEN.pistole.col],
  ['SURROUNDED? ALT-FIRE EMPTIES THE SHOTGUN IN ONE GO', WAFFEN.flinte.col],
  ['A CROWD OF SMALL ONES? SWEEP THE UZI, AND NONE OF THEM GETS CLOSER', WAFFEN.uzi.col],
  ['THREE ROCKETS AT ONCE ARE EXPENSIVE - BUT NO ONE IS LEFT STANDING', WAFFEN.raketenwerfer.col],
  ['PLASMA RIFLE: HOLD ALT-FIRE, SWEEP ACROSS THEM ALL, LET GO', WAFFEN.plasmagewehr.col],
  ['ONCE THE LASER IS HOT, ALT-FIRE RELEASES IT ALL AT ONCE', WAFFEN.laser.col],
  ['TWO UZIS HOSE THEM DOWN WITH LEAD - WATCH YOUR AMMO', WAFFEN.uzi.col],
  ['KEEP THE LASER ON THEM: THE LONGER IT BURNS, THE DEEPER IT CUTS', WAFFEN.laser.col],
  ["THE PLASMA RIFLE'S BOLTS FIND THEIR OWN PREY", WAFFEN.plasmagewehr.col],
  ['GRENADES LEFT LYING WAIT AS MINES - ONE SETS OFF THE NEXT', WAFFEN.granatwerfer.col],
  ['A RIFT ALSO SWALLOWS THEIR SHOTS - AND SETS OFF GRENADES ON THE GROUND', WAFFEN.gravitation.col],
  [ui.touch ? 'AN EMPTY GUN RELOADS ITSELF - THE DEAD DROP AMMO BOXES' : ui.pad ? 'X RELOADS, Y SWITCHES WEAPONS' : 'R RELOADS, 0 TO 9 OR THE MOUSE WHEEL SWITCHES WEAPONS', LAV],
];

/** Kniffe, die auf der Startseite reihum unten stehen */
export const tips = (ui: Ui): [string, RGB][] => [
  ...(ui.flags.waffen ? klassisch(ui) : relikt(ui)),
  ['KILLS FILL THE SOUL CHALICE: BOONS AT THE ALTAR', SOUL],
  ['BLOOD MOON: SLAY THE LORD, CHOOSE A BOON', [1, 0.5, 0.45]],
  ['LIFELIGHTS: FIRST THE CANDLE DIES, THEN YOU', CANDLE],
  ['FINAL WAVE CRUSHED? THE GATE AT THE ALTAR LEADS OUT', GOLD],
];

/** Die Wahl eines Segens: Er kommt vom gefallenen Fürsten, aus der vollen Seelenschale oder aus einem Pakt */
export const boonFrom = (g: Game): [string, RGB][] =>
  g.choiceWhy === 'altar'
    ? [[g.turm ? 'EARNED THE HARD WAY' : 'THE SOUL CHALICE IS FULL', SOUL]]
    : g.choiceWhy === 'pact'
      ? [['THE PACT IS FULFILLED', YELLOW]]
      : [
          [g.lord.name, g.lord.col],
          ['HAS FALLEN', LAV],
        ];

/** Oben links unter den Punkten, die Seelenschale: Kills füllen sie; ist sie voll, wartet am Altar ein Segen – im Turm gibt es Geld, darum ist sie dort grün. Liefert, wo darunter die Reihe der Segen beginnt. */
export function gauge({ r, g, ui }: Frame): number {
  const hud = r.hud;
  const { souls } = g.rules;
  if (!g.turm && !g.perkLeft && !g.boonWaiting) return 37;
  const waiting = !g.turm && g.boonWaiting;
  const col = g.turm ? GELD : SOUL;
  const k = waiting ? 1 : Math.min(1, souls.now / souls.goal);
  const beat = waiting ? 0.6 + 0.4 * Math.sin(ui.clock * 9) : 1;
  hud.sprite2d('soulicon', 9, 36, 1, INK);
  hud.sprite2d('soulicon', 8, 35, 1, [col[0] * beat, col[1] * beat, col[2] * beat], waiting ? 0.9 : 0.3);
  hud.fill(18, 37, 44, 4, INK);
  hud.fill(19, 38, 42, 2, g.turm ? [0.07, 0.16, 0.11] : [0.14, 0.09, 0.22]);
  const sw = Math.round(42 * k);
  if (sw > 0) hud.fill(19, 38, sw, 2, [col[0] * beat, col[1] * beat, col[2] * beat], waiting ? 0.8 : 0.3);
  if (waiting && Math.floor(ui.clock * 3) % 3 !== 0) hud.text('BOON AT THE ALTAR', 66, 35, 1, SOUL, 0, 0.6);
  return 47;
}

/** Oben in der Mitte: wo man gerade ist (vor der ersten Welle: die Ankunft) */
export const where = (g: Game): string => {
  if (!g.wave && g.director.lead) return 'BRACE YOURSELF';
  const S = g.stations;
  if (g.turm) return g.turm.ort;
  // (hat der Ort nur eine, braucht es keine Zahl)
  if (S) return 'STATION ' + (S.at + 1) + '/' + S.list.length + (S.now.waves > 1 ? ' - WAVE ' + Math.max(1, S.wave) + '/' + S.now.waves : '');
  return 'WAVE ' + g.wave + '/' + g.rules.waves;
};

/** Darunter, in der Zeile y: der Fürst; die Pause und der Ruf am Altar; die Letzten; der Pakt; das Ziel der Partie – was davon am dringendsten ist. Steht dort nichts: false. */
export function status(f: Frame, y: number): boolean {
  const { r, g, ui, cx } = f;
  const hud = r.hud;
  const D = g.director,
    R = g.rules;
  if (g.boss) {
    bossBar(f, y);
    return true;
  }
  if (D.lead > 0 && g.wave === 0) {
    const soon = D.restT <= 3;
    if (!soon || Math.floor(ui.clock * 4) & 1) hud.text('THE HORDE COMES IN ' + Math.max(1, Math.ceil(D.restT)), cx, y, 1, soon ? YELLOW : LAV, 0.5, soon ? 0.5 : 0.2);
  } else if (R.won) {
    // bezwungen: hinaus geht es am Altar
    const lines = R.portal.ready ? ['THE GATE IS OPEN', 'STEP THROUGH WHEN READY'] : [g.turm ? 'A GATE OPENS ON THE HELIPAD' : 'A GATE OPENS AT THE ALTAR'];
    if (ui.earned) lines.push('UNLOCKED: ' + ui.earned);
    inked(hud, lines[Math.floor(ui.clock / 2) % lines.length], cx, y, 1, GOLD, 0.5, 0.4);
  } else if (g.turm?.zeile) {
    // der Turm: ein Auftrag, eine Geisel, ein Pult, eine Karte in der Hand – und wie weit es ist
    const { text, col, k } = g.turm.zeile;
    inked(hud, text, cx, y, 1, col, 0.5, 0.45);
    if (k !== undefined) {
      const w = 84,
        x = Math.round(cx - w / 2);
      hud.fill(x - 1, y + 9, w + 2, 5, INK);
      hud.fill(x, y + 10, w, 3, [0.1, 0.14, 0.18]);
      hud.fill(x, y + 10, Math.round(w * k), 3, col, 0.7);
    }
  } else if (g.stations?.done) {
    // die Station ist überstanden: weiter geht es, wenn der Spieler es will
    const next = g.stations.list[g.stations.at + 1]?.name ?? '';
    if (g.stations.open) inked(hud, [g.turm ? g.turm.auf : 'THE GATE IS OPEN', 'NEXT: ' + next][Math.floor(ui.clock / 2) % 2], cx, y, 1, GOLD, 0.5, 0.4);
  } else if (D.resting && g.wave > 0) {
    if (R.callT > 0 && D.restT > CALL_LEAD) {
      const w = 60,
        x = Math.round(cx - w / 2);
      hud.text('THE WAVE IS COMING - HOLD STILL', cx, y, 1, CYAN, 0.5, 0.5);
      hud.fill(x - 1, y + 9, w + 2, 4, INK);
      hud.fill(x, y + 10, Math.round((w * R.callT) / CALL_HOLD), 2, CYAN, 0.7);
      return true;
    }
    // Pause: wann es weitergeht – und wie man nicht so lange wartet
    const soon = D.restT <= 5;
    // (beides im Wechsel)
    if (D.restT > CALL_LEAD && ui.clock % 5 > 3) hud.text(R.streak > 0 ? 'STREAK X' + R.streak + (g.turm ? ' - CALL AT THE CASE' : ' - CALL AT THE ALTAR') : g.turm ? 'CALL IT NOW AT THE ARMORY CASE' : 'CALL IT NOW AT THE ALTAR', cx, y, 1, R.streak > 0 ? YELLOW : DIM, 0.5, R.streak > 0 ? 0.2 : 0);
    else if (!soon || Math.floor(ui.clock * 4) & 1) hud.text((g.wave + 1 === R.waves ? 'FINAL' : 'NEXT') + ' WAVE IN ' + Math.ceil(D.restT), cx, y, 1, soon ? YELLOW : LAV, 0.5, soon ? 0.5 : 0.2);
  } else if (D.lastFew > 0) {
    hud.text(D.lastFew === 1 ? 'ONE ENEMY LEFT' : D.lastFew + ' ENEMIES LEFT', cx, y, 1, YELLOW, 0.5, 0.4);
  } else if (g.pact.deal) {
    // der Pakt, unter dem die Welle steht
    const p = PACTS[g.pact.deal.id];
    hud.text('PACT: ' + p.name, cx, y, 1, p.col, 0.5, 0.3);
  } else if (ui.goal > 0 && D.waveT < GOAL_TIME) {
    // Ziel der Partie: diese Welle schaffen, dann öffnet sich die nächste Arena (steht nur da, wenn eine Welle beginnt)
    const soon = g.wave >= ui.goal;
    hud.text('NEW ARENA AFTER WAVE ' + ui.goal, cx, y, 1, soon ? YELLOW : DIM, 0.5, soon ? 0.4 : 0);
  } else return false;
  return true;
}

/**
 * Brutpforten: ein kleines Kreuz dort, woher der Nachschub kommt – so sieht man, wo die Front steht und wo der Rücken frei
 * ist. Ist die Arena bezwungen, blinkt dort das Tor.
 */
export function radar(f: Frame, cx: number, cy: number): void {
  const { r, g, ui } = f;
  if (g.rules.arsenal) radarMunition(f, cx, cy);
  else radarVials(f, cx, cy);
  if (g.rules.won) {
    radarSpot(g, g.altar.x, g.altar.z, at);
    const big = Math.floor(ui.clock * 5) & 1 ? 4 : 2;
    r.hud.fill(Math.round(cx + at.x - big / 2), Math.round(cy + at.y - big / 2), big, big, GOLD, 0.8);
  }
  // ... und an einer überstandenen Station der Weg zur nächsten
  const way = g.stations?.way;
  if (way) {
    radarSpot(g, way.x, way.z, at);
    const big = Math.floor(ui.clock * 5) & 1 ? 4 : 2;
    r.hud.fill(Math.round(cx + at.x - big / 2), Math.round(cy + at.y - big / 2), big, big, GOLD, 0.8);
  }
  // ... und darunter, wie weit der Alarm im Turm ist: drei Lampen, im Lockdown blinken sie
  const alarm = g.turm?.alarm;
  if (alarm && (alarm.stufe || alarm.lockdown))
    for (let i = 0; i < 3; i++) {
      const an = alarm.lockdown ? Math.floor(ui.clock * 6 + i) % 3 !== 0 : i < alarm.stufe;
      r.hud.fill(cx - 16 + i * 11, cy + 25, 10, 4, INK);
      r.hud.fill(cx - 15 + i * 11, cy + 26, 8, 2, an ? [1, 0.72, 0.26] : [0.2, 0.17, 0.2], an ? 0.9 : 0);
    }
  // ... und was im Turm zu holen oder zu tun ist: ein Kreuz in seiner Farbe, auch vom Rand her
  for (const z of g.turm?.ziele() ?? []) {
    radarSpot(g, z.x, z.z, at);
    const big = Math.floor(ui.clock * 4) & 1 ? 5 : 3,
      px = Math.round(cx + at.x),
      py = Math.round(cy + at.y);
    r.hud.fill(px - (big - 1) / 2, py, big, 1, z.col, 0.9);
    r.hud.fill(px, py - (big - 1) / 2, 1, big, z.col, 0.9);
  }
  for (const p of g.rifts.list) {
    radarSpot(g, p.x, p.z, at);
    const a = 0.4 + 0.6 * p.glow;
    r.hud.fill(Math.round(cx + at.x - 1.5), Math.round(cy + at.y - 0.5), 3, 1, RIFT, a);
    r.hud.fill(Math.round(cx + at.x - 0.5), Math.round(cy + at.y - 1.5), 1, 3, RIFT, a);
  }
}
