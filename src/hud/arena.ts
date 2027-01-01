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
  ['KILLS HEIZEN DEIN RELIKT AUF: JE HEISSER, DESTO GRÖSSER UND SCHNELLER', MOON],
  ['STEHT DER KAMPF STILL, KÜHLT ES AB UND FÄLLT STUFE UM STUFE ZURÜCK', CORES.burn.col],
  ['STUFE III WIRD NACH WELLE ' + OPEN[2] + ' FREI, STUFE IV NACH DEM ERSTEN FÜRSTEN', YELLOW],
  ['NACH JEDER WELLE ZWEI KERNE AM ALTAR - EINER FORMT DEIN RELIKT', CORES.arc.col],
  ['JEDEN KERN VOLLENDET EIN SEGEN: SPRENG WIRD MIT SCHWEREM KALIBER ZUM MÖRSER', CORES.blast.col],
  ['DER ZWILLING LEGT EINE ZWEITE IN DEINE LINKE HAND', PERKS.twin.col],
  [ui.touch || ui.pad ? 'LEERES MAGAZIN? ES LÄDT VON SELBST - AMPULLEN LASSEN DIE TOTEN FALLEN' : 'R LÄDT NACH - AMPULLEN LASSEN DIE TOTEN FALLEN', LAV],
];
/** ... und zu den klassischen Waffen */
const klassisch = (ui: Ui): [string, RGB][] => [
  ['DIE PISTOLE GEHT NIE LEER - WAS SONST SCHIESST, FRISST MUNITION', WAFFEN.pistole.col],
  ['WEN DIE MACHETE FÄLLT, DER LÄSST DREIMAL SO VIEL MUNITION FALLEN', WAFFEN.machete.col],
  ['ZWEI HIEBE FÜR ALLE VOR DIR, DER DRITTE VON OBEN FÜR EINEN: ER SPALTET SCHILDE', WAFFEN.machete.col],
  ['NEUE WAFFEN SCHWEBEN ÜBER DEM ALTAR, NACH GESCHAFFTEN WELLEN', YELLOW],
  ['DIE SCHROTFLINTE LÄDT PATRONE FÜR PATRONE: DRÜCK AB, UND SIE HÖRT AUF', WAFFEN.flinte.col],
  ['NAH DRAN TRIFFT DIE GANZE GARBE - WEIT WEG NUR NOCH EIN PAAR KUGELN', WAFFEN.flinte.col],
  ['DUM-DUM-GESCHOSSE REISSEN AUF: TRIFF EINMAL, UND ER VERBLUTET VON SELBST', WAFFEN.dumdum.col],
  ['EXPLOSIONSGESCHOSSE STECKEN ERST: DER GETROFFENE FLIEGT ZU DEN ANDEREN - DANN KNALLT ES', WAFFEN.spreng.col],
  ['SUPER SCHROT RÄUMT ZWEI SCHRITT WEIT ALLES AB - DAHINTER FAST NICHTS MEHR', WAFFEN.superschrot.col],
  [ui.touch ? 'EIN KNOPF WECHSELT DIE MUNITION, SOBALD DU BESONDERE HAST' : ui.pad ? 'STEUERKREUZ HOCH ODER RUNTER WECHSELT DIE MUNITION' : 'T WECHSELT DIE MUNITION - ODER DIE ZIFFER DER WAFFE NOCH EINMAL', LAV],
  [ui.touch ? 'DER KNOPF RECHTS TUT MIT JEDER WAFFE ETWAS ANDERES' : ui.pad ? 'LT TUT MIT JEDER WAFFE ETWAS ANDERES' : 'DER RECHTSKLICK TUT MIT JEDER WAFFE ETWAS ANDERES', LAV],
  ['ZÜNDE DEINE GRANATEN SELBST: ERST WARTEN, BIS ALLE DARÜBER STEHEN', WAFFEN.granatwerfer.col],
  ['LASS DIE PLASMAKUGEL MITTEN UNTER IHNEN PLATZEN, NICHT ERST AN DER WAND', WAFFEN.plasma.col],
  ['GEWORFEN KOMMT DIE MACHETE ZURÜCK - UND SCHNEIDET AUCH AUF DEM RÜCKWEG', WAFFEN.machete.col],
  ['HALTE DIE ZWEITE TASTE UND ZIEL IN RUHE: DIE PISTOLE TRIFFT DANN DREIMAL SO SCHWER', WAFFEN.pistole.col],
  ['STEHEN SIE UM DICH HERUM? DIE ZWEITE TASTE LEERT DIE SCHROTFLINTE IN EINEM ZUG', WAFFEN.flinte.col],
  ['VIELE KLEINE VOR DIR: SCHWENK DIE UZI, UND KEINER VON IHNEN KOMMT NÄHER', WAFFEN.uzi.col],
  ['DREI RAKETEN AUF EINMAL SIND TEUER - ABER DANACH STEHT KEINER MEHR', WAFFEN.raketenwerfer.col],
  ['PLASMAGEWEHR: HALTE DIE ZWEITE TASTE, FAHR ÜBER ALLE, LASS LOS', WAFFEN.plasmagewehr.col],
  ['IST DER LASER HEISS, GIBT DIE ZWEITE TASTE ALLES AUF EINMAL AB', WAFFEN.laser.col],
  ['AUS ZWEI UZIS KOMMT BLEI WIE AUS EINEM SCHLAUCH - ACHTE AUF DEN VORRAT', WAFFEN.uzi.col],
  ['HALTE DEN LASER DRAUF: JE LÄNGER ER BRENNT, DESTO TIEFER SCHNEIDET ER', WAFFEN.laser.col],
  ['DIE BOLZEN DES PLASMAGEWEHRS SUCHEN SICH IHR ZIEL SELBST', WAFFEN.plasmagewehr.col],
  ['GRANATEN, DIE LIEGEN BLEIBEN, WARTEN ALS MINEN - EINE ZÜNDET DIE NÄCHSTE', WAFFEN.granatwerfer.col],
  ['EIN RISS VERSCHLUCKT AUCH IHRE GESCHOSSE - UND ZÜNDET LIEGENDE GRANATEN', WAFFEN.gravitation.col],
  [ui.touch ? 'IST SIE LEER, LÄDT SIE VON SELBST - SCHACHTELN LASSEN DIE TOTEN FALLEN' : ui.pad ? 'X LÄDT NACH, Y WECHSELT DIE WAFFE' : 'R LÄDT NACH, 0 BIS 9 ODER DAS MAUSRAD WECHSELT DIE WAFFE', LAV],
];

/** Kniffe, die auf der Startseite reihum unten stehen */
export const tips = (ui: Ui): [string, RGB][] => [
  ...(ui.flags.waffen ? klassisch(ui) : relikt(ui)),
  ['KILLS FÜLLEN DIE SEELENSCHALE: SEGEN AM ALTAR', SOUL],
  ['BLUTMOND: FÜRST STÜRZEN, SEGEN WÄHLEN', [1, 0.5, 0.45]],
  ['LEBENSLICHTER: ERST ERLISCHT DIE KERZE, DANN DU', CANDLE],
  ['LETZTE WELLE GESCHAFFT? DAS TOR AM ALTAR FÜHRT HINAUS', GOLD],
];

/** Die Wahl eines Segens: Er kommt vom gefallenen Fürsten, aus der vollen Seelenschale oder aus einem Pakt */
export const boonFrom = (g: Game): [string, RGB][] =>
  g.choiceWhy === 'altar'
    ? [['DIE SEELENSCHALE IST VOLL', SOUL]]
    : g.choiceWhy === 'pact'
      ? [['DER PAKT IST ERFÜLLT', YELLOW]]
      : [
          [g.lord.name, g.lord.col],
          ['IST GEFALLEN', LAV],
        ];

/** Oben links unter den Punkten, die Seelenschale: Kills füllen sie; ist sie voll, wartet am Altar ein Segen. Liefert, wo darunter die Reihe der Segen beginnt. */
export function gauge({ r, g, ui }: Frame): number {
  const hud = r.hud;
  const { souls } = g.rules;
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
}

/** Oben in der Mitte: wo man gerade ist (vor der ersten Welle: die Ankunft) */
export const where = (g: Game): string => {
  if (!g.wave && g.director.lead) return 'MACH DICH BEREIT';
  const S = g.stations;
  // (hat der Ort nur eine, braucht es keine Zahl)
  if (S) return 'STATION ' + (S.at + 1) + '/' + S.list.length + (S.now.waves > 1 ? ' - WELLE ' + Math.max(1, S.wave) + '/' + S.now.waves : '');
  return 'WELLE ' + g.wave + '/' + g.rules.waves;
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
    if (!soon || Math.floor(ui.clock * 4) & 1) hud.text('DIE BRUT KOMMT IN ' + Math.max(1, Math.ceil(D.restT)), cx, y, 1, soon ? YELLOW : LAV, 0.5, soon ? 0.5 : 0.2);
  } else if (R.won) {
    // bezwungen: hinaus geht es am Altar
    const lines = R.portal.ready ? ['DAS TOR AM ALTAR STEHT OFFEN', 'GEH HINEIN, WENN DU SO WEIT BIST'] : ['AM ALTAR ÖFFNET SICH EIN TOR'];
    if (ui.earned) lines.push('FREIGESCHALTET: ' + ui.earned);
    inked(hud, lines[Math.floor(ui.clock / 2) % lines.length], cx, y, 1, GOLD, 0.5, 0.4);
  } else if (g.stations?.done) {
    // die Station ist überstanden: weiter geht es, wenn der Spieler es will
    const next = g.stations.list[g.stations.at + 1].name;
    if (g.stations.open) inked(hud, ['DAS GITTER IST OFFEN', 'WEITER: ' + next][Math.floor(ui.clock / 2) % 2], cx, y, 1, GOLD, 0.5, 0.4);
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
  for (const p of g.rifts.list) {
    radarSpot(g, p.x, p.z, at);
    const a = 0.4 + 0.6 * p.glow;
    r.hud.fill(Math.round(cx + at.x - 1.5), Math.round(cy + at.y - 0.5), 3, 1, RIFT, a);
    r.hud.fill(Math.round(cx + at.x - 0.5), Math.round(cy + at.y - 1.5), 1, 3, RIFT, a);
  }
}
