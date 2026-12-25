// Was der Spieler im Turm in Händen hält, im Bild: die Waffe, die gerade dran ist, ihre Munition – und darüber klein die andere,
// die er noch bei sich trägt, mit allem, was für sie da ist. Jede Waffe zeichnet sich selbst: pistol.ts, shotgun.ts.
import { ADLER } from '../art/waffen/adler-ablauf';
import { LINKE } from '../art/waffen/adler-doppel';
import type { Bild } from '../art/waffen/bank';
import { KEILER, KEILER_BLANK } from '../art/waffen/keiler-ablauf';
import { vorrat } from '../art/waffen/munition';
import { towerOf } from '../game/rules';
import { BRASS } from '../game/weapons/ammo';
import type { Weapon } from '../game/weapons/belt';
import type { Frame, Shift } from './face';
import { flying, HOT, icon, light, sprite } from './hand';
import { DIM, INK, LAV, OFF } from './kit';
import { between, drawPistol, drawPistolAmmo } from './pistol';
import { drawShells, drawShotgun } from './shotgun';

/** Zeichnet Bilder auf Vorrat, damit später nichts ruckelt: bei jedem `jeden`-ten Aufruf eines (im Titel zügig, im Spiel nur nebenbei) */
let turn = 0;
export function prepareWeapons(jeden = 2): void {
  if (turn >= 0 && ++turn % jeden === 0 && !ADLER.vorrat() && !vorrat() && !KEILER.vorrat() && !LINKE.vorrat() && !KEILER_BLANK.vorrat()) turn = -1;
}

const armed = (f: Frame) => towerOf(f.g)!;
const boom = (f: Frame): boolean => armed(f).belt.hand === armed(f).shotgun;

export function drawWeapon(f: Frame): void {
  prepareWeapons(6);
  light(f);
  if (boom(f)) drawShotgun(f);
  else drawPistol(f);
  flying(f, armed(f).cases);
}

/** Mit einer Pistole in jeder Hand weicht das Leben zwischen sie */
export const vitals = (f: Frame): { life: Shift; dash: Shift } | null => (!boom(f) && armed(f).pistol.left ? between(f) : null);

/** Umrisse, die Mündung nach links */
const PISTOL = ['wwwwwwwwwww.', 'wwwwwwwwwwww', '......wwwww.', '......w.www.', '........www.', '........www.'];
const TWO = ['......wwwwwwwwwww.', '......wwwwwwwwwwww', '............wwwww.', 'wwwwwwwwwww.w.www.', 'wwwwwwwwwwww..www.', '......wwwww...www.', '......w.www.......', '........www.......', '........www.......'];
const SHOTGUN = ['wwwwwwwwwwwwwwwwww....', 'wwwwwwwwwwwwwwwwwwww..', '...wwwwww...wwwwwwwww.', '...............w..wwww', '.................wwww.'];
const shape = (rows: string[]) => (): Bild => icon(rows, { w: '#ffffff' });

export function drawArsenal(f: Frame): void {
  const at = boom(f) ? drawShells(f) : drawPistolAmmo(f);
  const [other] = armed(f).belt.others;
  if (at && other) spare(f, other, at.x, at.y);
}

/** Die andere: Taste, Umriss und alles, was für sie da ist. Kurz nach dem Wechsel und wenn die eine leer wird, leuchtet sie. */
function spare(f: Frame, w: Weapon, x: number, y: number): void {
  const { r, ui } = f;
  const { belt, ammo, pistol } = armed(f);
  const two = w === pistol && pistol.left !== null;
  const [name, rows] = w !== pistol ? ['umriss_flinte', SHOTGUN] : two ? ['umriss_zwei', TWO] : ['umriss_pistole', PISTOL];
  const s = sprite(r, name, shape(rows));
  if (!s) return;
  const n = w.ammo + w.rest;
  const { hand } = belt;
  const call = n > 0 && hand.ammo + hand.rest <= 2 && Math.floor(ui.clock * 5) % 2 === 1;
  const fresh = ammo.got.sort === w.sort ? Math.max(0, 1 - ammo.got.t / 0.6) : 0;
  const col = n === 0 ? OFF : call || fresh > 0 ? BRASS : LAV;
  // (auf dem Handy tippt man darauf, am Pad drückt man den Stick)
  const key = ui.touch || ui.pad ? '' : 'TAB';
  const wide = rows[0].length;
  const kw = key ? r.hud.textWidth(key) + 4 : 0;
  const count = '' + n;
  const x0 = Math.round(x - (kw + wide + 4 + r.hud.textWidth(count)) / 2);
  if (key) r.hud.text(key, x0, y, 1, call ? BRASS : DIM, 0);
  const top = y + 3 - Math.floor(rows.length / 2);
  r.hud.sprite2d(s.name, x0 + kw + 1, top + 1, 1, INK);
  r.hud.sprite2d(s.name, x0 + kw, top, 1, col, fresh * 0.6);
  r.hud.text(count, x0 + kw + wide + 4, y, 1, n === 0 ? HOT : fresh > 0 ? BRASS : LAV, 0, fresh * 0.6);
}
