// Womit die Söldner schießen: dieselben Waffen wie der Spieler (data/arsenal.ts), mit demselben Schaden, demselben Takt und derselben Streuung. Was
// sofort trifft, rechnet hier; was fliegt, übernimmt geschosse.ts.
import { clamp, rand } from '../../core/util';
import { hieb as hoert, schuss } from '../../klang/soeldner';
import { WAFFEN, type WaffenId } from '../data/arsenal';
import type { Enemy } from '../entities';
import type { Game } from '../game';
import type { Kaempfer } from './kaempfer';
import type { Match } from './match';
import type { Rivale } from './rivale';

/** So hoch trägt er die Mündung, so weit vor sich */
const HOCH = 0.74,
  VORN = 0.42;
/** So dick ist, wer getroffen wird; so hoch ist seine Mitte */
const DICK = 0.38,
  MITTE = 0.68;
/** So weit vor dem Spieler endet, was er von einem Strahl sieht */
const VORM_AUGE = 1.1;
/** Weiter (Schritt) fliegt keine Kugel */
const WEIT = 40;
/** Blei fliegt nicht ganz gerade (Bogenmaß) */
const STREUT: Partial<Record<WaffenId, number>> = { uzi: 0.03, chaingun: 0.035, pistole: 0.008 };

/** Ein Schuss von ihm. hieb: der wievielte mit der Machete */
export function feuert(g: Game, m: Match, R: Rivale, e: Enemy, hieb: number): void {
  const id = R.waffe;
  R.schussT = 0;
  R.schuesse++;
  const vol = g.volAt(e.x, e.z);
  if (id === 'machete') {
    schlaegt(g, m, R, e, hieb, vol);
    return;
  }
  R.laut = m.zeit;
  const W = WAFFEN[id];
  // (die schnellen hört man nur jedes zweite Mal: Das Ohr merkt es nicht, der Mischer schon)
  if (!(W.hagel || W.strahl) || R.schuesse % 2) g.sfx.play(schuss(vol, id));
  const dx = Math.cos(R.look),
    dz = Math.sin(R.look);
  const x = e.x + dx * VORN,
    y = e.y + HOCH,
    z = e.z + dz * VORN;
  if (W.kugel || W.bolzen || W.rakete || W.granate) {
    m.geschosse.feuert(R, id, x, y, z, R.look, W.eine.dmg);
    return;
  }
  const wer = new Map<Kaempfer, Treffer>();
  const { schrot } = W;
  if (schrot) {
    for (let i = 0; i < schrot.zahl; i++) {
      // (gleichmäßig über den Kegel, jede ein wenig anders)
      const a = R.look + schrot.streuung * clamp(((i + 0.5) / schrot.zahl) * 2 - 1 + rand(-0.25, 0.25), -1, 1);
      kugel(g, m, R, e, x, y, z, a, (d) => W.eine.dmg * clamp(1 - ((d - schrot.nah) / (schrot.weit - schrot.nah)) * 0.75, 0, 1), wer, i % 3 === 0, W.col);
    }
  } else if (W.strahl) {
    const dmg = W.eine.dmg * (R.hitze >= 1 ? W.strahl.mal : 1);
    const b = kugel(g, m, R, e, x, y, z, R.look, () => dmg, wer, false, W.col);
    R.strahl = { ax: x, ay: y, az: z, ...b, t: 0 };
  } else {
    const a = R.look + rand(-1, 1) * (STREUT[id] ?? 0);
    kugel(g, m, R, e, x, y, z, a, () => W.eine.dmg, wer, !W.hagel || R.schuesse % 2 === 0, W.col);
  }
  for (const [o, t] of wer) m.trifft(R, o, t.dmg, W.eine.name, t.x, t.y, t.z, dx * 0.5, dz * 0.5);
}

interface Treffer {
  dmg: number;
  x: number;
  y: number;
  z: number;
}

/** Wen trifft der Strahl von dort zuerst? Liefert, wo er endet */
function kugel(g: Game, m: Match, R: Rivale, e: Enemy, x: number, y: number, z: number, a: number, dmg: (d: number) => number, wer: Map<Kaempfer, Treffer>, spur: boolean, col: readonly [number, number, number]): { bx: number; by: number; bz: number } {
  const A = g.arena;
  const dx = Math.cos(a),
    dz = Math.sin(a);
  // (er zielt auch hinauf und hinab: so steil wie zu dem, den er meint)
  const o = R.ziel,
    steil = o ? (o.y + MITTE - y) / Math.max(1, Math.hypot(o.x - e.x, o.z - e.z)) : 0;
  let bis = Math.abs(steil) < 0.06 ? A.rayLevel(e.x, e.z, y, dx, dz, WEIT) : A.ray(e.x, e.z, dx, dz, WEIT, A.shot);
  let wen: Kaempfer | null = null;
  for (const k of m.alle) {
    if (k === R || !k.lebt) continue;
    const ex = k.x - e.x,
      ez = k.z - e.z,
      t = ex * dx + ez * dz;
    if (t < 0.05 || t > bis + 0.2 || ex * ex + ez * ez - t * t > DICK * DICK) continue;
    if (A.hasHeights && !A.sight(e.x, e.y + 0.9, e.z, k.x, k.y + 0.8, k.z)) continue;
    bis = t;
    wen = k;
  }
  const bx = e.x + dx * bis,
    bz = e.z + dz * bis,
    by = wen ? wen.y + MITTE + rand(-0.12, 0.12) : Math.max(A.hoverAt(bx, bz), y + steil * bis);
  // (was den Spieler trifft, sieht er nur bis kurz vor sein Gesicht: Dicht vor dem Auge füllte ein fingerdicker Strahl das ganze Bild)
  const sicht = wen === m.ich ? Math.max(0.1, bis - VORM_AUGE) / bis : 1;
  const ende = { bx: e.x + (bx - e.x) * sicht, by: y + (by - y) * sicht, bz: e.z + (bz - e.z) * sicht };
  if (spur) g.tracers.push({ ax: x, ay: y, az: z, ...ende, t: 0, life: 0.08, col: [...col], w: 0.02 });
  if (wen) {
    const d = dmg(bis);
    const t = wer.get(wen);
    if (t) t.dmg += d;
    else if (d > 0) wer.set(wen, { dmg: d, x: bx, y: by, z: bz });
  } else if (bis < WEIT && Math.hypot(bx - g.x, bz - g.z) < 16) {
    // in die Mauer
    const k = bis - 0.06;
    g.parts.burst(e.x + dx * k, by, e.z + dz * k, 3, [0.75, 0.68, 0.55], 1.8, 0.3, 0.024, 3);
  }
  return ende;
}

/** Die Machete: wer vor ihm steht. Jeder dritte Hieb ist ein schwerer */
function schlaegt(g: Game, m: Match, R: Rivale, e: Enemy, hieb: number, vol: number): void {
  const K = WAFFEN.machete.klinge!;
  const schwer = hieb % 3 === 0;
  g.sfx.play(hoert(vol, schwer));
  const weit = schwer ? K.dritter.weit : K.weit;
  for (const o of m.alle) {
    if (o === R || !o.lebt) continue;
    const dx = o.x - e.x,
      dz = o.z - e.z,
      d = Math.hypot(dx, dz) || 0.01;
    if (d > weit || Math.abs(o.y - e.y) > 0.8 || Math.abs(Math.atan2(Math.sin(Math.atan2(dz, dx) - R.look), Math.cos(Math.atan2(dz, dx) - R.look))) > K.bogen) continue;
    if (!g.arena.los(e.x, e.z, o.x, o.z, g.arena.shot)) continue;
    m.trifft(R, o, schwer ? K.dritter.dmg : WAFFEN.machete.eine.dmg, 'MACHETE', o.x - (dx / d) * 0.2, o.y + MITTE, o.z - (dz / d) * 0.2, (dx / d) * 1.5, (dz / d) * 1.5);
  }
}
