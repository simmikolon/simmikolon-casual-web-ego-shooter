// Was der Spieler in Händen hält, im Bild: die Waffe, die gerade dran ist, ihre Munition – und darüber klein die anderen,
// die er noch bei sich trägt, mit allem, was für sie da ist. Jede Waffe zeichnet sich selbst: pistol.ts, shotgun.ts, smg.ts.
import { koerne, type Korn } from '../art/waffen/bank';
import type { Sorte } from '../art/waffen/munition';
import { vorrat } from '../art/waffen/vorrat';
import { CORES } from '../game/data/arms';
import { BRASS } from '../game/weapons/ammo';
import type { Weapon } from '../game/weapons/belt';
import { params } from '../params';
import type { Frame, Shift } from './face';
import { flying, HOT, icon, light, sprite } from './hand';
import { DIM, INK, LAV, OFF, RADAR_SCALE, radarSpot } from './kit';
import { drawPistol, drawPistolAmmo } from './pistol';
import { between, endless, lift, topOf } from './rounds';
import { drawShells, drawShotgun } from './shotgun';
import { drawSmg, drawSmgAmmo } from './smg';

/** So fein sind die Waffen gezeichnet: im Turm grob wie die Gegner, in der Gruft doppelt so fein (?korn=2 zeigt sie auch dort wie im Turm) */
export const GRAIN: { tower: Korn; crypt: Korn } = { tower: 2, crypt: params.get('korn') === '2' ? 2 : 1 };

const armed = (f: Frame) => f.g.rules.arsenal!;

/** Umrisse, die Mündung nach links */
const PISTOL = ['wwwwwwwwwww.', 'wwwwwwwwwwww', '......wwwww.', '......w.www.', '........www.', '........www.'];
const TWO = ['......wwwwwwwwwww.', '......wwwwwwwwwwww', '............wwwww.', 'wwwwwwwwwww.w.www.', 'wwwwwwwwwwww..www.', '......wwwww...www.', '......w.www.......', '........www.......', '........www.......'];
const SHOTGUN = ['wwwwwwwwwwwwwwwwww....', 'wwwwwwwwwwwwwwwwwwww..', '...wwwwww...wwwwwwwww.', '...............w..wwww', '.................wwww.'];
const SMG = ['......ww......', '...wwwwwwwwwww', 'wwwwwwwwwwwwww', '...wwwwwwwwwww', '....www.www...', '........www...', '........ww....', '........ww....'];
const SMGS = ['............ww......', '.........wwwwwwwwwww', '......wwwwwwwwwwwwww', '.........wwwwwwwwwww', '......ww......www...', '...wwwwwwwwwww.ww...', 'wwwwwwwwwwwwww.w....', '...wwwwwwwwwww.w....', '....www.www.........', '........www.........', '........ww..........', '........ww..........'];

/** Je Waffe: sie selbst, ihre Munition (liefert, wo darüber noch Platz ist) und ihr Umriss, wenn sie gerade nicht dran ist */
interface View {
  draw(f: Frame): void;
  ammo(f: Frame): { x: number; y: number } | null;
  shape(f: Frame): [name: string, rows: string[]];
}
const VIEW: Record<Sorte, View> = {
  fuenfzig: { draw: drawPistol, ammo: drawPistolAmmo, shape: (f) => (armed(f).pistol.twin ? ['umriss_zwei', TWO] : ['umriss_pistole', PISTOL]) },
  kaliber12: { draw: drawShotgun, ammo: drawShells, shape: () => ['umriss_flinte', SHOTGUN] },
  neun: { draw: drawSmg, ammo: drawSmgAmmo, shape: (f) => (armed(f).smg.twin ? ['umriss_mps', SMGS] : ['umriss_mp', SMG]) },
};

export function drawWeapon(f: Frame): void {
  const { belt, cases } = armed(f);
  const grain = GRAIN[f.g.rules.rage ? 'crypt' : 'tower'];
  vorrat(grain, 6);
  koerne(grain);
  light(f);
  VIEW[belt.hand.sort].draw(f);
  flying(f, cases);
}

/** Mit einer Waffe in jeder Hand weicht das Leben zwischen sie – und wo die zweite kommt und geht (im Rausch), bleibt es gleich dort */
export const vitals = (f: Frame): { life: Shift; dash: Shift } | null => (armed(f).belt.hand.twin || lift(f) ? between(f) : null);

export function drawArsenal(f: Frame): void {
  const { belt } = armed(f);
  const at = VIEW[belt.hand.sort].ammo(f);
  if (at && belt.others.length) spares(f, belt.others, at.x, lift(f) ? topOf(f) - 13 - lift(f) : at.y);
}

/**
 * Die anderen, nebeneinander: Taste, Umriss und alles, was für sie da ist. Ist es nur eine, steht dort TAB, sonst bei jeder ihre
 * Ziffer (auf dem Handy tippt man darauf, am Pad drückt man den Stick). Kurz nach einem Fund und wenn die in der Hand leer wird,
 * leuchten sie.
 */
function spares(f: Frame, all: Weapon[], x: number, y: number): void {
  const { r, ui } = f;
  const { hud } = r;
  const { belt, ammo, charges } = armed(f);
  const empty = belt.hand.ammo + belt.hand.rest <= 2;
  const items = all.map((w) => {
    const [name, rows] = VIEW[w.sort].shape(f);
    const key = ui.touch || ui.pad ? '' : all.length > 1 ? '' + belt.slot(w) : 'TAB';
    const n = w.ammo + w.rest;
    const kw = key ? hud.textWidth(key) + (all.length > 1 ? 3 : 4) : 0;
    return { w, name, rows, key, n, kw, wide: kw + rows[0].length + 4 + (n === Infinity ? 11 : hud.textWidth('' + n)) };
  });
  const GAP = 9;
  let x0 = Math.round(x - (items.reduce((a, i) => a + i.wide, 0) + GAP * (items.length - 1)) / 2);
  for (const { w, name, rows, key, n, kw, wide } of items) {
    const s = sprite(r, name, () => icon(rows, { w: '#ffffff' }));
    const call = n > 0 && empty && Math.floor(ui.clock * 5) % 2 === 1;
    const fresh = ammo.got.sort === w.sort ? Math.max(0, 1 - ammo.got.t / 0.6) : 0;
    const charge = charges.of(w);
    const col = n === 0 ? OFF : call || fresh > 0 ? BRASS : LAV;
    if (key) hud.text(key, x0, y, 1, call ? BRASS : DIM, 0);
    const top = y + 3 - Math.floor(rows.length / 2);
    if (s) {
      hud.sprite2d(s.name, x0 + kw + 1, top + 1, 1, INK);
      // (steckt in ihr ein Kern, trägt sie seine Farbe, und darunter steht, wie viel von ihm übrig ist)
      const core = charge && n > 0 ? CORES[charge.kind].col : null;
      hud.sprite2d(s.name, x0 + kw, top, 1, core ?? col, core ? 0.5 + 0.2 * Math.sin(ui.clock * 5) : fresh * 0.6);
      if (core) hud.fill(x0 + kw, top + rows.length + 1, Math.max(1, Math.round(rows[0].length * charge!.left)), 1, core, 0.5);
    }
    if (n === Infinity) endless(f, x0 + kw + rows[0].length + 4, y + 1, LAV);
    else hud.text('' + n, x0 + kw + rows[0].length + 4, y, 1, n === 0 ? HOT : fresh > 0 ? BRASS : LAV, 0, fresh * 0.6);
    x0 += wide + GAP;
  }
}

const spot = { x: 0, y: 0 };
/**
 * Munition auf dem Radar: messingfarbene Punkte; wer kaum noch etwas hat, sieht die nächste auch von weit her (und eine Waffe,
 * die da liegt, sieht jeder).
 */
export function radarAmmo(f: Frame, cx: number, cy: number): void {
  const { g, r, ui } = f;
  const { ammo } = armed(f);
  const last = ammo.weapon ?? ammo.lying.find((p) => p.beam) ?? (ammo.best <= 8 ? ammo.nearest() : null);
  for (const p of ammo.lying) {
    if (p !== last && Math.hypot(p.x - g.x, p.z - g.z) * RADAR_SCALE > 18) continue;
    radarSpot(g, p.x, p.z, spot);
    const big = p === last && Math.floor(ui.clock * 5) & 1 ? 3 : 2;
    r.hud.fill(Math.round(cx + spot.x - big / 2), Math.round(cy + spot.y - big / 2), big, big, BRASS, 0.7);
  }
}
