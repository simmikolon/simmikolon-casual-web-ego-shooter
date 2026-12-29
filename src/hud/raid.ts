// Das Gesicht des Überfalls: ACHERON, Abteile zur Wahl, Verstärkung am Terminal – und im Bild, was im Abteil ansteht: unentdeckt,
// abgeriegelt, die Übertragung, der Weg ins nächste. Was ihn im Ablauf ausmacht, steht in game/rules/raid.ts.
//
// Die Waffe und ihre Munition zeichnet hud/belt.ts.
import { vorrat } from '../art/waffen/vorrat';
import { DATA, FREE, LIME, SHUT } from '../game/mechanics/raid';
import { RAID_HOUSE, RAID_NAME, SECTORS } from '../game/raid';
import { raidOf } from '../game/rules';
import { BRASS } from '../game/weapons/ammo';
import type { RGB } from '../gfx/renderer';
import type { Ui } from '../hud';
import { drawArsenal, drawWeapon, GRAIN, radarAmmo, vitals } from './belt';
import type { Face } from './face';
import { CYAN, DIM, EMBER, INK, LAV, OFF, radarSpot, YELLOW } from './kit';

const at = { x: 0, y: 0 };
/** Das Abteil, mit dem es losgehen soll */
const start = (ui: Ui): string => SECTORS[ui.sel].raid!.sectors[ui.sel].name;

export const RAID_FACE: Face = {
  name: RAID_NAME,
  col: LIME,
  about: 'FÜNF ABTEILE, EINE PISTOLE: DIE ZENTRALE VON ' + RAID_HOUSE,
  title: RAID_NAME,
  titleCol: [
    [0.94, 1, 0.72],
    [0.24, 0.62, 0.06],
  ],
  motto: RAID_HOUSE + ' BRINGT SIE HINÜBER. BRING SIE ZURÜCK.',
  plate: true,
  tips: (ui) => [
    ['JEDES ABTEIL RIEGELT HINTER DIR AB - KLÄRE ES', LIME],
    ['ABTEIL GEKLÄRT: AM TERMINAL DIE DATEN ZIEHEN', DATA],
    ['DANACH WÄHLST DU EINE VERSTÄRKUNG', FREE],
    ['POSTEN AHNEN NICHTS - BIS EINER DICH SIEHT ODER HÖRT', YELLOW],
    ['SCHREIBTISCHE HALTEN KEINE KUGEL AUF - HECKEN UND SCHRÄNKE SCHON', CYAN],
    ['DURCH GLAS KANN MAN SCHIESSEN - SIE AUCH', CYAN],
    ['IM LABOR STEHEN TANKS - EIN SCHUSS LÄSST SIE BERSTEN', LIME],
    ['IM KÜHLWASSER BIST DU LANGSAM - NIMM DIE STEGE', LIME],
    ['ACHT SCHUSS IM MAGAZIN - LADE NACH, SOLANGE DU DECKUNG HAST', BRASS],
    ['WER FÄLLT, LÄSST MUNITION FALLEN - HEB SIE AUF', BRASS],
    ['AB DEM DRITTEN ABTEIL HABEN SÖLDNER EINE ZWEITE ADLER DABEI', BRASS],
    [(ui.touch ? 'SCHUB' : ui.pad ? 'A: SCHUB' : 'SHIFT: SCHUB') + ' - RAUS AUS DER SCHUSSLINIE, HINTER DIE SÄULE', CYAN],
  ],
  level: 'ABTEIL',
  from: 'START IN',
  tab: (ui) => 'START: ABTEIL ' + (ui.sel + 1) + ' VON ' + SECTORS.length,
  record: (ui) =>
    ui.selBest > 0 || ui.beaten
      ? [
          ['BESTWERT', '' + ui.selBest],
          [RAID_HOUSE, ui.beaten ? 'GEFALLEN' : 'IM GESCHÄFT', ui.beaten ? FREE : LAV],
        ]
      : null,
  picked: start,

  perks: 'VERSTÄRKUNG',
  perksFrom: 'JEDES GEKLÄRTE ABTEIL BRINGT EINE VERSTÄRKUNG',
  choice(g) {
    const { way } = raidOf(g)!;
    const next = way.def.sectors[way.no + 1];
    return {
      title: 'VERSTÄRKUNG',
      y: 17,
      scale: 3,
      edge: [0.24, 0.62, 0.06],
      why: [
        [way.sector.term.done, DATA],
        ['WEITER: ' + (next?.name ?? ''), LIME],
      ],
    };
  },

  reached: (g) => ['ABTEIL', raidOf(g)!.way.no + 1 + '/' + SECTORS.length],
  won: { line: () => RAID_HOUSE + ' IST GEFALLEN', col: FREE, edge: [0.16, 0.42, 0.06] },

  alt: 'NACHLADEN',
  rausch: false,
  prepare: () => vorrat(GRAIN),
  weapon: drawWeapon,
  arsenal: drawArsenal,
  vitals,
  gauge: () => 37,

  where(g) {
    const { way } = raidOf(g)!;
    return way.sector.name + (way.step === 'kampf' ? ' - WELLE ' + Math.max(1, way.wave + 1) + '/' + way.sector.waves.length : '');
  },

  /** Was gerade ansteht: das nächste Abteil, unentdeckt, die Letzten, das Terminal */
  status({ r, g, ui, cx }, y) {
    const hud = r.hud;
    const D = g.director;
    const { way } = raidOf(g)!;
    const blink = Math.floor(ui.clock * 3) % 3 !== 0;
    if (way.step === 'ende') {
      if (!way.done && Math.floor(ui.clock * 5) & 1) hud.text('KERN KRITISCH', cx, y, 1, LIME, 0.5, 0.6);
    } else if (way.step === 'daten') {
      const k = Math.min(1, way.load);
      const col = way.last ? LIME : DATA;
      if (way.busy) hud.text(way.sector.term.name + ' ' + Math.floor(k * 100) + '%', cx, y, 1, col, 0.5, 0.5);
      else if (blink) hud.text('ZUM TERMINAL - ' + way.sector.term.name, cx, y, 1, col, 0.5, 0.5);
      if (k > 0) {
        hud.fill(Math.round(cx - 41), y + 9, 82, 3, INK);
        hud.fill(Math.round(cx - 40), y + 10, Math.round(80 * k), 1, col, 0.6);
      }
    } else if (way.step === 'weg') {
      if (way.alarm) hud.text('ALARM - HINEIN', cx, y, 1, SHUT, 0.5, 0.4);
      else if (blink) hud.text((way.no === way.def.from ? 'BRICH EIN - ' : 'SCHOTT OFFEN - ') + way.sector.name, cx, y, 1, FREE, 0.5, 0.5);
    } else if (D.resting) hud.text('NÄCHSTE WELLE IN ' + Math.max(1, Math.ceil(D.restT)), cx, y, 1, LAV, 0.5, 0.2);
    else if (D.lastFew > 0) hud.text(D.lastFew === 1 ? 'NOCH EIN GEGNER' : 'NOCH ' + D.lastFew + ' GEGNER', cx, y, 1, YELLOW, 0.5, 0.4);
    else if (!way.alarm) hud.text('UNENTDECKT', cx, y, 1, DIM, 0.5);
    else if (D.posted > 0) hud.text(D.posted === 1 ? 'EIN POSTEN AHNT NOCH NICHTS' : D.posted + ' POSTEN AHNEN NOCH NICHTS', cx, y, 1, OFF, 0.5);
    return true;
  },

  /** Die Zugänge, aus denen Verstärkung kommt (kleine Kreuze) – und, was blinkt: das Terminal oder das offene Schott */
  radar(f, cx, cy) {
    const { r, g, ui } = f;
    const hud = r.hud;
    const { way } = raidOf(g)!;
    const spots: { x: number; z: number; col: RGB | null }[] = [];
    if (way.step === 'kampf' && way.alarm) for (const p of way.sector.entries) spots.push({ x: p.x, z: p.z, col: null });
    if (way.step === 'daten') spots.push({ x: way.sector.term.x, z: way.sector.term.z, col: way.last ? LIME : DATA });
    if (way.step === 'weg') for (const p of way.sector.open.length ? way.sector.open : [way.sector.mid]) spots.push({ x: p.x, z: p.z, col: FREE });
    radarAmmo(f, cx, cy);
    for (const p of spots) {
      radarSpot(g, p.x, p.z, at);
      if (p.col) {
        const big = Math.floor(ui.clock * 5) & 1;
        const n = big ? 4 : 2;
        hud.fill(Math.round(cx + at.x - n / 2), Math.round(cy + at.y - n / 2), n, n, p.col, big ? 1 : 0.6);
      } else {
        hud.fill(Math.round(cx + at.x - 1.5), Math.round(cy + at.y - 0.5), 3, 1, EMBER, 0.5);
        hud.fill(Math.round(cx + at.x - 0.5), Math.round(cy + at.y - 1.5), 1, 3, EMBER, 0.5);
      }
    }
  },
};
