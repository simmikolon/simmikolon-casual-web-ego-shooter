// Das Gesicht der Arenen: NEONGRUFT, Arenen zur Wahl, Segen, Seelenschale, Fürst, Rufserie, Pakt – und auf dem Radar die
// Brutpforten. Was die Arenen im Ablauf ausmacht, steht in game/rules/arena.ts.
import { CANDLE, SOUL } from '../game/common';
import { CORES, HOT_LEVEL, TWIN_LEVEL, WEAPONS } from '../game/data/arms';
import { ARENAS } from '../game/arenas';
import { GOLD } from '../game/data/enemies';
import { PACTS } from '../game/data/pacts';
import { PERKS } from '../game/data/perks';
import { CALL_HOLD, CALL_LEAD } from '../game/data/waves';
import { RIFT } from '../game/ai/rifts';
import { arenaOf } from '../game/rules';
import { MOON, OPEN } from '../game/weapons/relic';
import type { RGB } from '../gfx/renderer';
import type { Ui } from '../hud';
import { drawArsenal, drawHands } from './arsenal';
import type { Face, Frame } from './face';
import { drawRelic, drawRelicPanel, radarVials } from './relic';
import { BLOOD, CYAN, DIM, INK, inked, LAV, mmss, PINK, radarSpot, YELLOW } from './kit';

const at = { x: 0, y: 0 };
/** So lange steht zu Beginn einer Welle da, welche es für die nächste Arena braucht (s) */
const GOAL_TIME = 6;

/** Seine Leiste, solange alles an ihm abprallt */
const PROOF: RGB = [0.2, 0.62, 0.95];

/** Der Fürst: Name und Lebensleiste; unter der Marke gerät er in Raserei */
function bossBar({ r, g, ui, W, cx }: Frame, y: number): void {
  const hud = r.hud;
  const boss = g.boss!;
  const k = Math.max(0, boss.hp / boss.maxHp) * (boss.state === 0 ? Math.min(1, boss.t / Math.max(0.01, boss.spawnT)) : 1);
  const raging = g.lord.rages(boss);
  const { acts } = g.rules.lord;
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
  // hier beginnt die Raserei – und wo er in Akten kämpft, steht an jedem Ende eine Marke
  for (let i = 1; i < Math.max(2, acts); i++) hud.fill(fx0 + Math.round(fw * g.lord.rageAt * i), y, 1, 4, acts > 1 || boss.hp < boss.maxHp * g.lord.rageAt * i ? INK : LAV);
}

/** Kniffe dort, wo man das Relikt trägt – und wo noch das alte Arsenal */
const RELIC_TIPS = (ui: Ui): [string, RGB][] => [
  ['KILLS HEIZEN DEIN RELIKT AUF: JE HEISSER, DESTO GRÖSSER UND SCHNELLER', MOON],
  ['STEHT DER KAMPF STILL, KÜHLT ES AB UND FÄLLT STUFE UM STUFE ZURÜCK', CORES.burn.col],
  ['STUFE III WIRD NACH WELLE ' + OPEN[2] + ' FREI, STUFE IV NACH DEM ERSTEN FÜRSTEN', YELLOW],
  ['NACH JEDER WELLE ZWEI KERNE AM ALTAR - EINER FORMT DEIN RELIKT', CORES.arc.col],
  ['JEDEN KERN VOLLENDET EIN SEGEN: SPRENG WIRD MIT SCHWEREM KALIBER ZUM MÖRSER', CORES.blast.col],
  ['DER ZWILLING LEGT EINE ZWEITE IN DEINE LINKE HAND', PERKS.twin.col],
  [ui.touch || ui.pad ? 'LEERES MAGAZIN? ES LÄDT VON SELBST - AMPULLEN LASSEN DIE TOTEN FALLEN' : 'R LÄDT NACH - AMPULLEN LASSEN DIE TOTEN FALLEN', LAV],
];
const OLD_TIPS = (ui: Ui): [string, RGB][] => [
  ['KILLS HEIZEN AUF: x' + TWIN_LEVEL + ' DOPPEL-UZIS - x' + HOT_LEVEL + ' ROTGLUT', PINK],
  ['KERN VOM ALTAR HOLEN - KILLS LADEN IHN NACH', CORES.arc.col],
  ['ACHT KERNE - JEDER FÄRBT AUCH DIE ENTLADUNG', CORES.pull.col],
  [ui.touch ? 'FLINTE, SÄGE, RAKETEN: SONDERWAFFEN LIEGEN BEREIT' : 'SONDERWAFFEN LIEGEN BEREIT - ' + (ui.pad ? 'STICK-KLICK' : 'TAB') + ' WECHSELT', WEAPONS.shotgun.col],
];

export const ARENA_FACE: Face = {
  name: 'ARENEN',
  col: CYAN,
  about: 'WELLE UM WELLE IN DEN ARENEN DER GRUFT',
  title: 'NEONGRUFT',
  titleCol: [
    [0.75, 1, 1],
    [0.85, 0.12, 0.75],
  ],
  motto: 'ÜBERLEBE. BIS ZUM LETZTEN FÜRSTEN.',
  plate: false,
  // (die Kulisse der Nachbarn: So stockt nichts, wenn man weiterblättert)
  prepare: ({ sel }) => ARENAS.some((a, i) => Math.abs(i - sel) < 2 && a.sketch?.()),
  tips: (ui) => [
    ...(ARENAS[ui.sel]?.relic ? RELIC_TIPS(ui) : OLD_TIPS(ui)),
    ['KILLS FÜLLEN DIE SEELENSCHALE: SEGEN AM ALTAR', SOUL],
    ['BLUTMOND: FÜRST STÜRZEN, SEGEN WÄHLEN', [1, 0.5, 0.45]],
    ['LEBENSLICHTER: ERST ERLISCHT DIE KERZE, DANN DU', CANDLE],
    ['LETZTE WELLE GESCHAFFT? DAS TOR AM ALTAR FÜHRT HINAUS', GOLD],
  ],
  level: 'ARENA',
  from: 'ARENA',
  tab: (ui) => 'ARENA ' + (ui.sel + 1) + ' VON ' + ui.arenas,
  record: (ui) =>
    ui.selBest > 0 || ui.selTime > 0 ? [['BESTWERT', '' + ui.selBest], ...(ui.selTime > 0 ? [['BEZWUNGEN IN', mmss(ui.selTime), GOLD] as const] : [])] : null,
  picked: (ui) => ui.selName,

  perks: 'SEGEN',
  perksFrom: 'KILLS FÜLLEN DIE SEELENSCHALE',
  // (vom gefallenen Fürsten, aus der vollen Seelenschale oder aus einem Pakt)
  choice: (g) => ({
    title: 'SEGEN',
    y: 14,
    scale: 4,
    edge: [0.85, 0.12, 0.75],
    why:
      g.choiceWhy === 'altar'
        ? [['DIE SEELENSCHALE IST VOLL', SOUL]]
        : g.choiceWhy === 'pact'
          ? [['DER PAKT IST ERFÜLLT', YELLOW]]
          : [
              [g.lord.name, g.lord.col],
              ['IST GEFALLEN', LAV],
            ],
  }),

  reached: (g) => ['WELLE', g.wave + '/' + g.rules.waves],
  won: { line: (g) => g.arena.def.name + ' IST BEZWUNGEN', col: GOLD, edge: [0.62, 0.34, 0.04] },

  alt: 'ENTLADUNG',
  rausch: true,
  // (noch trägt man nicht in jeder Arena dasselbe: siehe game/rules/arena.ts)
  weapon: (f) => (f.g.rules.relic ? drawRelic(f) : drawHands(f)),
  arsenal: (f) => (f.g.rules.relic ? drawRelicPanel(f) : drawArsenal(f)),

  /** Seelenschale: Kills füllen sie; ist sie voll, wartet am Altar ein Segen */
  gauge({ r, g, ui }) {
    const hud = r.hud;
    const { souls } = arenaOf(g)!;
    if (!g.perkLeft && !g.boonWaiting) return 37;
    const waiting = g.boonWaiting;
    const k = waiting ? 1 : Math.min(1, souls.now / souls.goal);
    const beat = waiting ? 0.6 + 0.4 * Math.sin(ui.clock * 9) : 1;
    hud.sprite2d('soulicon', 9, 36, 1, INK);
    hud.sprite2d('soulicon', 8, 35, 1, [SOUL[0] * beat, SOUL[1] * beat, SOUL[2] * beat], waiting ? 0.9 : 0.3);
    hud.fill(18, 37, 44, 4, INK);
    hud.fill(19, 38, 42, 2, [0.14, 0.09, 0.22]);
    const sw = Math.round(42 * k);
    if (sw > 0) hud.fill(19, 38, sw, 2, [SOUL[0] * beat, SOUL[1] * beat, SOUL[2] * beat], waiting ? 0.8 : 0.3);
    if (waiting && Math.floor(ui.clock * 3) % 3 !== 0) hud.text('SEGEN AM ALTAR', 66, 35, 1, SOUL, 0, 0.6);
    return 47;
  },

  // (vor der ersten Welle: die Ankunft)
  where: (g) => (g.wave || !g.director.lead ? 'WELLE ' + g.wave + '/' + g.rules.waves : 'MACH DICH BEREIT'),

  /** Der Fürst; die Pause und der Ruf am Altar; die Letzten; der Pakt; das Ziel der Partie – was davon am dringendsten ist */
  status(f, y) {
    const { r, g, ui, cx } = f;
    const hud = r.hud;
    const D = g.director,
      R = arenaOf(g)!;
    if (g.boss) {
      bossBar(f, y);
      return true;
    }
    if (D.lead > 0 && g.wave === 0) {
      const soon = D.restT <= 3;
      if (!soon || Math.floor(ui.clock * 4) & 1) hud.text('DIE BRUT KOMMT IN ' + Math.max(1, Math.ceil(D.restT)), cx, y, 1, soon ? YELLOW : LAV, 0.5, soon ? 0.5 : 0.2);
    } else if (R.won) {
      // bezwungen: hinaus geht es am Altar
      const lines = R.portal.ready ? ['DAS TOR AM ALTAR STEHT OFFEN', 'GEH HINEIN, WENN DU SO WEIT BIST'] : ['AM ALTAR ÖFFNET SICH EIN TOR'];
      if (ui.earned) lines.push('FREIGESCHALTET: ' + ui.earned);
      inked(hud, lines[Math.floor(ui.clock / 2) % lines.length], cx, y, 1, GOLD, 0.5, 0.4);
    } else if (D.resting && g.wave > 0) {
      if (R.callT > 0 && D.restT > CALL_LEAD) {
        const w = 60,
          x = Math.round(cx - w / 2);
        hud.text('DIE WELLE KOMMT - BLEIB STEHEN', cx, y, 1, CYAN, 0.5, 0.5);
        hud.fill(x - 1, y + 9, w + 2, 4, INK);
        hud.fill(x, y + 10, Math.round((w * R.callT) / CALL_HOLD), 2, CYAN, 0.7);
        return true;
      }
      // Pause: wann es weitergeht – und wie man nicht so lange wartet
      const soon = D.restT <= 5;
      // (beides im Wechsel)
      if (D.restT > CALL_LEAD && ui.clock % 5 > 3) hud.text(R.streak > 0 ? 'RUFSERIE X' + R.streak + ' - RUF SIE AM ALTAR' : 'AM ALTAR RUFST DU SIE SOFORT', cx, y, 1, R.streak > 0 ? YELLOW : DIM, 0.5, R.streak > 0 ? 0.2 : 0);
      else if (!soon || Math.floor(ui.clock * 4) & 1) hud.text((g.wave + 1 === R.waves ? 'LETZTE' : 'NÄCHSTE') + ' WELLE IN ' + Math.ceil(D.restT), cx, y, 1, soon ? YELLOW : LAV, 0.5, soon ? 0.5 : 0.2);
    } else if (D.lastFew > 0) {
      hud.text(D.lastFew === 1 ? 'NOCH EIN GEGNER' : 'NOCH ' + D.lastFew + ' GEGNER', cx, y, 1, YELLOW, 0.5, 0.4);
    } else if (g.pact.deal) {
      // der Pakt, unter dem die Welle steht
      const p = PACTS[g.pact.deal.id];
      hud.text('PAKT: ' + p.name, cx, y, 1, p.col, 0.5, 0.3);
    } else if (ui.goal > 0 && D.waveT < GOAL_TIME) {
      // Ziel der Partie: diese Welle schaffen, dann öffnet sich die nächste Arena (steht nur da, wenn eine Welle beginnt)
      const soon = g.wave >= ui.goal;
      hud.text('NEUE ARENA NACH WELLE ' + ui.goal, cx, y, 1, soon ? YELLOW : DIM, 0.5, soon ? 0.4 : 0);
    } else return false;
    return true;
  },

  /**
   * Brutpforten: ein kleines Kreuz dort, woher der Nachschub kommt – so sieht man, wo die Front steht und wo der Rücken frei
   * ist. Ist die Arena bezwungen, blinkt dort das Tor. In der Totenuhr zieht der Kristall umher: ein goldener Punkt zeigt, wo er
   * liegt. Er flackert, wenn sich die Finsternis ankündigt, und blinkt dann dort, wohin man laufen soll.
   */
  radar(f, cx, cy) {
    const { r, g, ui } = f;
    if (g.rules.relic) radarVials(f, cx, cy);
    if (g.rules.won) {
      radarSpot(g, g.altar.x, g.altar.z, at);
      const big = Math.floor(ui.clock * 5) & 1 ? 4 : 2;
      r.hud.fill(Math.round(cx + at.x - big / 2), Math.round(cy + at.y - big / 2), big, big, GOLD, 0.8);
    }
    const { eclipse } = g.watch;
    if (eclipse.altar && !g.rules.won) {
      radarSpot(g, eclipse.altar.x, eclipse.altar.z, at);
      const beat = Math.floor(ui.clock * 5) & 1;
      const big = !eclipse.total ? 2 : beat ? 5 : 3;
      r.hud.fill(Math.round(cx + at.x - big / 2), Math.round(cy + at.y - big / 2), big, big, GOLD, eclipse.total ? 0.9 : eclipse.phase === 1 && beat ? 0.12 : 0.4);
    }
    for (const p of g.rifts.list) {
      radarSpot(g, p.x, p.z, at);
      const a = 0.4 + 0.6 * p.glow;
      r.hud.fill(Math.round(cx + at.x - 1.5), Math.round(cy + at.y - 0.5), 3, 1, RIFT, a);
      r.hud.fill(Math.round(cx + at.x - 0.5), Math.round(cy + at.y - 1.5), 1, 3, RIFT, a);
    }
  },
};
