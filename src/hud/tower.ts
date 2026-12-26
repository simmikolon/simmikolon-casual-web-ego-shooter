// Das Gesicht des Turms: TURMSTURM, Etagen zur Wahl, Verstärkung im Aufzug – und im Bild, was auf der Etage ansteht:
// unentdeckt, Alarm, Schlüsselkarte, Stromausfall, Lichtschalter, das Ventil am Schwimmbecken, das Signal und der Zug, der Weg zum Aufzug. Was den Turm im Ablauf ausmacht,
// steht in game/rules/tower.ts.
//
// Waffen und Munition zeichnet hud/belt.ts.
import { CORES } from '../game/data/arms';
import type { Game } from '../game/game';
import { towerOf } from '../game/rules';
import { FLOORS, floorName, TOWER_HOUSE, TOWER_NAME } from '../game/tower';
import { AQUA, FREE } from '../game/mechanics/pool';
import { PINK } from '../game/mechanics/rettung';
import { GO, HONEY } from '../game/mechanics/zug';
import type { RGB } from '../gfx/renderer';
import type { Ui } from '../hud';
import type { Face } from './face';
import { BLOOD, CYAN, DIM, EMBER, INK, LAV, OFF, RADAR_SCALE, radarSpot, YELLOW } from './kit';
import { BRASS } from '../game/weapons/ammo';
import { drawArsenal, drawWeapon, prepareWeapons, vitals } from './belt';

/** Das Bernstein seines Schriftzugs, das Grün des freien Aufzugs */
const TOWER: RGB = [1, 0.72, 0.3];
const LIFT: RGB = [0.4, 1, 0.55];
/** ... und die Schlüsselkarte */
const CARD: RGB = [1, 0.82, 0.35];

const at = { x: 0, y: 0 };
/** Der Name der Etage, auf der es losgehen soll */
const start = (ui: Ui): string => floorName(FLOORS[ui.sel].tower!.no);
const floorOf = (g: Game): number => towerOf(g)!.floor.no;

export const TOWER_FACE: Face = {
  name: TOWER_NAME,
  col: TOWER,
  about: 'TESTMODUS: ETAGE FÜR ETAGE DURCH DEN ' + TOWER_HOUSE,
  title: TOWER_NAME,
  titleCol: [
    [1, 0.92, 0.66],
    [0.9, 0.34, 0.08],
  ],
  motto: 'EIN TURM. EINE NACHT. ETAGE FÜR ETAGE.',
  // (der helle Marmor der Empfangshalle schluckt die Fußzeile)
  plate: true,
  tips: (ui) => [
    ['POSTEN AHNEN NICHTS - BIS EINER DICH SIEHT ODER HÖRT', TOWER],
    ['ROTER LASER: DER SCHÜTZE ZIELT - RAUS AUS DER LINIE', BLOOD],
    ['SCHREIBTISCHE HALTEN KEINE KUGEL AUF - STELLWÄNDE SCHON', CYAN],
    ['NACH DEM ALARM KOMMT VERSTÄRKUNG DURCHS TREPPENHAUS', EMBER],
    ['ETAGE GESICHERT: DER AUFZUG FÄHRT NACH OBEN', LIFT],
    ['IM AUFZUG WÄHLST DU EINE VERSTÄRKUNG', CORES.arc.col],
    ['ACHT SCHUSS IM MAGAZIN - LADE NACH, SOLANGE DU DECKUNG HAST', TOWER],
    ['SCHNELL GEKLICKT SCHIESST SCHNELL - RUHIG GEZIELT TRIFFT', CYAN],
    ['WER FÄLLT, LÄSST MUNITION FALLEN - HEB SIE AUF', BRASS],
    ['ALLES VERSCHOSSEN? SCHLAG MIT DER PISTOLE ZU', EMBER],
    ['DER ERSTE BRECHER LÄSST SEINE FLINTE FALLEN - HOL SIE DIR', BRASS],
    ['DIE FLINTE FÜR NAH, DIE PISTOLE FÜR WEIT - ' + (ui.touch ? 'ANZEIGE ANTIPPEN' : (ui.pad ? 'STICK-KLICK' : 'TAB') + ' WECHSELT'), CYAN],
    ['WER EINEN GARDISTEN ERLEGT, BEKOMMT SEINE MP', BRASS],
    ['WEN EINE GARBE TRIFFT, DER ZIELT NICHT - ZIEH SIE ÜBER ALLE', CYAN],
    ['SÖLDNER HABEN EINE ADLER DABEI - DANN HAST DU ZWEI', BRASS],
    ['MIT ZWEI ADLERN BEKOMMST DU AUCH DIE ZWEITE MP', BRASS],
    ['ZWEI MPS: LADE IM FEUERN - DIE ANDERE HÄLT DRAUF', CYAN],
  ],
  level: 'ETAGE',
  from: 'START AUF',
  tab: (ui) => 'START: ' + start(ui),
  // der Bestwert gilt dem ganzen Turm – und ob er in dieser Stufe schon bezwungen ist
  record: (ui) =>
    ui.selBest > 0 || ui.beaten
      ? [
          ['BESTWERT', '' + ui.selBest],
          ['TURM', ui.beaten ? 'BEZWUNGEN' : 'NOCH BESETZT', ui.beaten ? LIFT : LAV],
        ]
      : null,
  picked: start,

  perks: 'VERSTÄRKUNG',
  perksFrom: 'IM AUFZUG WÄHLST DU EINE VERSTÄRKUNG',
  choice: (g) => ({
    title: 'VERSTÄRKUNG',
    y: 17,
    scale: 3,
    edge: [0.9, 0.34, 0.08],
    why: [
      ['DER AUFZUG FÄHRT - NÄCHSTER HALT:', LAV],
      [floorName(floorOf(g) + 1), TOWER],
    ],
  }),

  reached: (g) => (towerOf(g)!.floor.solo ? ['WELLE', '' + Math.max(1, towerOf(g)!.way.wave + 1)] : ['ETAGE', floorOf(g) === 0 ? 'EG' : '' + floorOf(g)]),
  won: (g) => {
    const saved = towerOf(g)?.way.rescue.def;
    return saved ? { line: saved.name + ' IST IN SICHERHEIT', col: PINK, edge: [0.3, 0.1, 0.5] } : { line: 'DER ' + TOWER_HOUSE + ' IST WIEDER FREI', col: LIFT, edge: [0.05, 0.4, 0.3] };
  },

  alt: 'NACHLADEN',
  rausch: false,
  prepare: prepareWeapons,
  weapon: drawWeapon,
  arsenal: drawArsenal,
  vitals,
  gauge: () => 37,

  where(g) {
    const { floor, way } = towerOf(g)!;
    const { no, waves } = floor;
    return floorName(no) + (waves.length > 1 ? ' - WELLE ' + Math.max(1, way.wave + 1) + '/' + waves.length : '');
  },

  /** Was auf der Etage ansteht: unentdeckt, die Letzten, der Weg zum Aufzug, die Fahrt */
  status({ r, g, ui, cx }) {
    const hud = r.hud;
    const D = g.director;
    const { floor, way: T } = towerOf(g)!;
    if (T.stage >= 2 && T.rescue.def) {
      hud.text(T.rescue.def.name + ' IST IN SICHERHEIT', cx, 28, 1, PINK, 0.5, 0.5);
    } else if (T.stage >= 2) {
      if (Math.floor(ui.clock * 4) & 1) hud.text(T.last ? 'AUFZUG FÄHRT ...' : 'AUFZUG FÄHRT ZU ETAGE ' + (floor.no + 1), cx, 28, 1, LIFT, 0.5, 0.5);
    } else if (T.secured) {
      if (Math.floor(ui.clock * 3) % 3 !== 0) hud.text(T.rescue.def ? 'INS BOOT - ' + T.rescue.def.name + ' KOMMT MIT' : 'GESICHERT - ZUM AUFZUG', cx, 28, 1, LIFT, 0.5, 0.5);
    } else if (T.fuse) {
      // der Strom ist aus: der Weg zum Kasten – und dort, wie weit die Arbeit ist
      const k = Math.min(1, T.fuse.k);
      const txt = T.fuse.busy ? 'SICHERUNGEN ' + Math.floor(k * 100) + '% - HALTE DIE STELLUNG' : k > 0 ? 'ZURÜCK ZUM SICHERUNGSKASTEN' : 'STROMAUSFALL - ZUM SICHERUNGSKASTEN';
      if (T.fuse.busy || Math.floor(ui.clock * 3) % 3 !== 0) hud.text(txt, cx, 28, 1, CYAN, 0.5, 0.5);
      if (k > 0) {
        hud.fill(Math.round(cx - 41), 37, 82, 3, INK);
        hud.fill(Math.round(cx - 40), 38, Math.round(80 * k), 1, LIFT, 0.6);
      }
    } else if (T.levers) {
      // die Lichtschalter: welcher als nächster dran ist, und wie viele schon brennen
      const all = T.levers.at;
      const at = all.find((s) => s.busy) ?? all.find((s) => s.def === T.lever)!;
      const txt = 'LICHTSCHALTER ' + all.filter((s) => s.done).length + '/' + all.length + ' - ' + (at.busy ? 'BLEIB STEHEN' : at.def.name);
      if (at.busy || Math.floor(ui.clock * 3) % 3 !== 0) hud.text(txt, cx, 28, 1, at.def.col, 0.5, 0.5);
      if (at.k > 0) {
        hud.fill(Math.round(cx - 41), 37, 82, 3, INK);
        hud.fill(Math.round(cx - 40), 38, Math.round(80 * Math.min(1, at.k)), 1, at.def.col, 0.6);
      }
    } else if (T.basin.work) {
      // das Ventil: der Weg dorthin – und dort, wie leer das Becken ist
      const u = T.basin.work;
      const k = Math.min(1, u.k);
      const txt = u.busy || k >= FREE ? 'BECKEN ' + Math.floor(k * 100) + '% LEER' + (u.busy ? ' - HALTE DIE STELLUNG' : ' - ES LÄUFT AB') : k > 0 ? 'ZURÜCK ZUM VENTIL' : 'LASS DAS BECKEN AB - ZUM VENTIL BEIM MASCHINENRAUM';
      if (u.busy || k >= FREE || Math.floor(ui.clock * 3) % 3 !== 0) hud.text(txt, cx, 28, 1, AQUA, 0.5, 0.5);
      if (k > 0) {
        hud.fill(Math.round(cx - 41), 37, 82, 3, INK);
        hud.fill(Math.round(cx - 40), 38, Math.round(80 * k), 1, AQUA, 0.6);
      }
    } else if (T.train.phase === 'signal') {
      // das Signal: der Weg ins Stellwerk – und dort, wie weit der Hebel ist
      const k = Math.min(1, T.train.k);
      const txt = T.train.busy ? 'SIGNAL ' + Math.floor(k * 100) + '% - HALTE DIE STELLUNG' : k > 0 ? 'ZURÜCK ZUM HEBEL' : 'STELL DAS SIGNAL AUF FAHRT - ZUM STELLWERK';
      if (T.train.busy || Math.floor(ui.clock * 3) % 3 !== 0) hud.text(txt, cx, 28, 1, HONEY, 0.5, 0.5);
      if (k > 0) {
        hud.fill(Math.round(cx - 41), 37, 82, 3, INK);
        hud.fill(Math.round(cx - 40), 38, Math.round(80 * k), 1, HONEY, 0.6);
      }
    } else if (T.train.phase === 'board') {
      if (Math.floor(ui.clock * 3) % 3 !== 0) hud.text('STEIG IN DEN ZUG AUF GLEIS 1', cx, 28, 1, GO, 0.5, 0.5);
    } else if (T.train.phase === 'brake') {
      hud.text('NÄCHSTER HALT: ENDSTATION', cx, 28, 1, GO, 0.5, 0.4);
    } else if (T.rescue.phase === 'bound') {
      // die Geisel: der Weg zu ihr – und dort, wie weit die Fesseln sind
      const { k: done, busy } = T.rescue;
      const { name } = T.rescue.def!;
      const k = Math.min(1, done);
      const txt = busy ? 'FESSELN ' + Math.floor(k * 100) + '% - BLEIB BEI IHR' : k > 0 ? 'ZURÜCK ZU ' + name : 'BEFREIE ' + name;
      if (busy || Math.floor(ui.clock * 3) % 3 !== 0) hud.text(txt, cx, 28, 1, PINK, 0.5, 0.5);
      if (k > 0) {
        hud.fill(Math.round(cx - 41), 37, 82, 3, INK);
        hud.fill(Math.round(cx - 40), 38, Math.round(80 * k), 1, PINK, 0.6);
      }
    } else if (T.card) {
      if (Math.floor(ui.clock * 3) % 3 !== 0) hud.text('HOL DIE SCHLÜSSELKARTE', cx, 28, 1, CARD, 0.5, 0.5);
    } else if (T.keyed) {
      if (Math.floor(ui.clock * 3) % 3 !== 0) hud.text('MIT DER KARTE ZUR TÜR: ' + T.keyed.def.name, cx, 28, 1, CARD, 0.5, 0.5);
    } else if (D.resting) {
      if (T.wave >= 0) hud.text('NÄCHSTE WELLE IN ' + Math.max(1, Math.ceil(D.restT)), cx, 28, 1, LAV, 0.5, 0.2);
    } else if (D.lastFew > 0) hud.text(D.lastFew === 1 ? 'NOCH EIN GEGNER' : 'NOCH ' + D.lastFew + ' GEGNER', cx, 28, 1, YELLOW, 0.5, 0.4);
    else if (!T.alarm) hud.text('UNENTDECKT', cx, 28, 1, DIM, 0.5);
    else if (D.posted > 0) hud.text(D.posted === 1 ? 'EIN POSTEN AHNT NOCH NICHTS' : D.posted + ' POSTEN AHNEN NOCH NICHTS', cx, 28, 1, OFF, 0.5);
    // ein Schloss, das nach genug Abschüssen aufgeht: wie weit es ist (nur, solange darüber nichts Dringenderes steht)
    const due = T.due;
    if (due && T.alarm && !D.resting && T.stage === 0) {
      const need = due.def.kills!;
      const txt = due.def.name + ' ' + Math.min(T.kills, need) + '/' + need;
      const y = D.lastFew > 0 || D.posted > 0 ? 38 : 28;
      const w = hud.textWidth(txt);
      hud.text(txt, cx, y, 1, DIM, 0.5);
      const x0 = Math.round(cx - w / 2);
      hud.fill(x0, y + 9, w, 1, [0.2, 0.14, 0.3]);
      hud.fill(x0, y + 9, Math.round(w * Math.min(1, T.kills / need)), 1, CARD, 0.4);
    }
    return 38;
  },

  /**
   * Die Treppenhäuser, aus denen nach dem Alarm Verstärkung kommt (ein Kreuz wie die Brutpforten) – und, sobald die Etage
   * gesichert ist, der Aufzug nach oben. Ebenso die Schlüsselkarte, die Tür, zu der sie passt, und eine Tür, die eben
   * aufgegangen ist (sie blinken).
   */
  radar({ r, g, ui }, cx, cy) {
    const hud = r.hud;
    const { floor, way, ammo } = towerOf(g)!;
    const spots: { x: number; z: number; col: RGB | null }[] = [];
    const aim = way.target;
    if (way.secured) spots.push({ x: floor.exit.x, z: floor.exit.z, col: LIFT });
    else if (way.alarm) for (const p of floor.entries) if (g.arena.reachable(p.x, p.z)) spots.push({ x: p.x, z: p.z, col: null });
    if (way.fuse) spots.push({ x: way.fuse.def.x, z: way.fuse.def.z, col: CYAN });
    else if (way.levers) for (const s of way.levers.at) s.done || spots.push({ x: s.def.x, z: s.def.z, col: s.def.col });
    else if (way.basin.work) spots.push({ x: way.basin.work.def.x, z: way.basin.work.def.z, col: AQUA });
    else if (way.train.goal && way.train.phase === 'signal') spots.push({ x: way.train.goal.x, z: way.train.goal.z, col: HONEY });
    else if (way.rescue.goal) spots.push({ x: way.rescue.goal.x, z: way.rescue.goal.z, col: PINK });
    else if (way.card) spots.push({ x: way.card.x, z: way.card.z, col: CARD });
    else if (aim && !way.secured) spots.push({ x: aim.door.x, z: aim.door.z, col: aim.col });
    // Munition: messingfarbene Punkte; wer kaum noch etwas hat, sieht die nächste auch von weit her
    // (und eine Waffe, die da liegt, sieht jeder)
    const last = ammo.weapon ?? (ammo.best <= 8 ? ammo.nearest() : null);
    for (const p of ammo.lying) {
      if (p !== last && Math.hypot(p.x - g.x, p.z - g.z) * RADAR_SCALE > 18) continue;
      radarSpot(g, p.x, p.z, at);
      const big = p === last && Math.floor(ui.clock * 5) & 1 ? 3 : 2;
      hud.fill(Math.round(cx + at.x - big / 2), Math.round(cy + at.y - big / 2), big, big, BRASS, 0.7);
    }
    for (const p of spots) {
      radarSpot(g, p.x, p.z, at);
      if (p.col) {
        if (Math.floor(ui.clock * 5) & 1) hud.fill(Math.round(cx + at.x - 2), Math.round(cy + at.y - 2), 4, 4, p.col, 1);
        else hud.fill(Math.round(cx + at.x - 1), Math.round(cy + at.y - 1), 2, 2, p.col, 0.6);
      } else {
        hud.fill(Math.round(cx + at.x - 1.5), Math.round(cy + at.y - 0.5), 3, 1, EMBER, 0.5);
        hud.fill(Math.round(cx + at.x - 0.5), Math.round(cy + at.y - 1.5), 1, 3, EMBER, 0.5);
      }
    }
  },
};
