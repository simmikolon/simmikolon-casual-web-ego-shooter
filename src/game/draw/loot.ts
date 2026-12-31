// Die Beute (Game.pickups): Herzen, Kräfte, Lebenslichter, Ampullen, Kerne, Waffen, Munition, der Segen – und was davon über
// dem Altar kreist (orbit), bis der Spieler es holt.
//
// Von außen: Game.draw() ruft jede Funktion an ihrer Stelle; altarLoot sagt zuvor, was am Altar wartet – danach
// färbt sich auch der Kristall (lamps.ts). Was fällt und was der Spieler aufhebt, entscheidet Game.
import type { Pickup } from '../entities';
import type { Game } from '../game';
import type { Camera, LightSet, Renderer, RGB } from '../../gfx/renderer';
import { away, CANDLE, FROST, HEART_HEAL, SOUL, WHITE } from '../common';
import { schachtel, seitlich } from '../../art/waffen/arsenal/fund';
import { CORES } from '../data/arms';
import { KALIBER, WAFFEN } from '../data/arsenal';

/** Die Farbe eines Kerns, einer Waffe, einer Schachtel Munition */
export const lootColor = (p: Pickup): RGB => (p.waffe ? WAFFEN[p.waffe].col : p.cal ? KALIBER[p.cal].col : CORES[p.core!].col);

/** Was über dem Altar wartet: ein Kern oder eine Waffe (altar), ein Segen (boon) */
export function altarLoot(g: Game): { altar: Pickup | null; boon: Pickup | null } {
  let altar: Pickup | null = null,
    boon: Pickup | null = null;
  for (const p of g.pickups) {
    if (!p.orbit) continue;
    if (p.kind === 'core' || p.kind === 'waffe') altar = p;
    else boon = p;
  }
  return { altar, boon };
}

/** Eines der kleinen Herzen aus dem Gnadenstoß (mercy.ts)? */
function small(p: Pickup): boolean {
  return p.heal !== undefined && p.heal < HEART_HEAL;
}

/** Jede Beute leuchtet in ihrer Farbe – der Kern am Altar nicht: für ihn leuchtet der Kristall. */
export function lootLights(g: Game, L: LightSet): void {
  for (const p of g.pickups) {
    if (p.kind === 'heart') {
      // (die kleinen aus dem Gnadenstoß kommen zu mehreren und dicht vor den Augen: zusammen so hell wie ein gewöhnliches)
      const k = small(p) ? 0.25 : 1;
      L.add(p.x, p.y + 0.22, p.z, 2.2, 0.9 * k, 0.15 * k, 0.3 * k);
    } else if (p.kind === 'over') L.add(p.x, p.y + 0.22, p.z, 3, 1.0, 0.8, 0.2);
    else if (p.kind === 'ward') L.add(p.x, p.y + 0.22, p.z, 3, 0.35, 0.6, 1.1);
    else if (p.kind === 'frost') L.add(p.x, p.y + 0.22, p.z, 3.2, 0.5, 0.85, 1.1);
    else if (p.kind === 'life') L.add(p.x, p.y + 0.3, p.z, 3.4, 1.1, 0.7, 0.25);
    else if (p.kind === 'boon') L.add(p.x, p.y + 0.25, p.z, 3.8, SOUL[0] * 1.2, SOUL[1] * 1.2, SOUL[2] * 1.2);
    else if (p.kind === 'vial' || p.kind === 'mun') {
      const c = lootColor(p);
      L.add(p.x, p.y + 0.22, p.z, 2.4, c[0] * 0.6, c[1] * 0.6, c[2] * 0.6);
    } else if (!p.orbit) {
      const c = lootColor(p);
      L.add(p.x, p.y + 0.25, p.z, 3.6, c[0] * 1.3, c[1] * 1.3, c[2] * 1.3);
    }
  }
}

/** Jedes nach seiner Art; der Segen steht in seiner Lichtsäule. */
export function drawLoot(g: Game, r: Renderer, cam: Camera, time: number, rx: number, rz: number): void {
  const A = g.arena;
  for (const p of g.pickups) {
    if (p.ttl < 3.5 && Math.floor(p.t * 8) & 1) continue; // blinkt vor dem Verschwinden
    const spin = Math.max(0.2, Math.abs(Math.cos(p.t * 3.2)));
    const y = (p.orbit ? p.y : Math.max(p.y, 0.06)) + (p.orbit ? 0 : Math.sin(p.t * 4) * 0.07);
    // (die Bilder sind so fein wie die Kulisse und liegen dort: art/deko/beute.ts)
    const far = Math.hypot(p.x - cam.x, p.z - cam.z);
    const schein = away(far),
      veil = 0.4 + 0.6 * schein;
    const show = (name: string, w: number, h: number, turn = 1, glow = 0.1 + 0.65 * schein, tint: RGB = WHITE, lift = 0): void => {
      // (ohne Breite: was pulsiert, spränge sonst auf der Grenze zwischen seinem nahen und seinem fernen Bild hin und her)
      const pic = r.prop(name, far);
      if (pic) r.world.billboard(pic, rx, rz, p.x, y + lift, p.z, w * turn, h, WHITE, tint, 1, 0, glow);
    };
    if (p.kind === 'heart') {
      // (die kleinen aus dem Gnadenstoß sind auch kleiner)
      const k = small(p) ? 0.72 : 1;
      show('b_herz', (15 / 32) * k, (13 / 32) * k, spin);
    }
    else if (p.kind === 'over') show('b_rausch', (13 / 32) * 1.2, (15 / 32) * 1.2, spin);
    else if (p.kind === 'ward') show('b_schild', (13 / 32) * 1.15, (15 / 32) * 1.15, spin);
    else if (p.kind === 'frost') {
      // der Eisstern dreht sich nicht, er funkelt
      const sz = (15 / 32) * (1.1 + 0.08 * Math.sin(p.t * 6));
      show('b_eis' + (Math.floor(p.t * 5) & 1), sz, sz);
      r.add.disc(rx, rz, p.x, y + sz * 0.5, p.z, 0.45, FROST[0], FROST[1], FROST[2], (0.22 + 0.08 * Math.sin(p.t * 6)) * veil);
    } else if (p.kind === 'life') {
      // die Kerze steht still, nur ihre Flamme flackert
      show('candle' + (Math.floor(p.t * 9) & 1), (9 / 32) * 1.3, (15 / 32) * 1.3, 1, 0);
      r.add.disc(rx, rz, p.x, y + 0.5, p.z, 0.42, CANDLE[0], CANDLE[1], CANDLE[2], 0.24 + 0.1 * Math.sin(p.t * 11));
    } else if (p.kind === 'boon') {
      // der Segen: ein Stern, der pulsiert – von überall her an seiner Lichtsäule zu erkennen
      const sz = (15 / 32) * (1.25 + 0.14 * Math.sin(p.t * 5));
      show('b_segen' + (Math.floor(p.t * 6) & 1), sz, sz);
      r.add.disc(rx, rz, p.x, y + sz * 0.5, p.z, 0.55, SOUL[0], SOUL[1], SOUL[2], (0.32 + 0.12 * Math.sin(p.t * 5)) * veil);
      if (p.orbit) {
        const k = 0.75 + 0.25 * Math.sin(time * 5 + 1);
        r.add.beam(p.x, y + 0.3, p.z, p.x, y + 9, p.z, cam.x, cam.y, cam.z, 0.14, SOUL[0], SOUL[1], SOUL[2], 0.1 * k);
        r.add.beam(p.x, y + 0.3, p.z, p.x, y + 9, p.z, cam.x, cam.y, cam.z, 0.04, SOUL[0], SOUL[1], SOUL[2], 0.34 * k);
      }
    } else if (p.kind === 'vial') {
      // Ampullen für das Relikt, in der Farbe seines Kerns
      const big = (p.mags ?? 1) > 2 ? 1.35 : 1.05;
      const w = (11 / 32) * big,
        h = (13 / 32) * big;
      const c = CORES[p.core!].col;
      show('b_ampullen', w, h, spin);
      show('b_ampullen_glas', w * (9 / 11), h * (11 / 13), spin, 0.1 + 0.7 * schein, c, h / 13);
      r.add.disc(rx, rz, p.x, y + h * 0.5, p.z, 0.36 * big, c[0], c[1], c[2], (0.2 + 0.06 * Math.sin(p.t * 5)) * veil);
    } else if (p.kind === 'waffe') {
      // eine Waffe: groß genug, dass man sie vom anderen Ende des Hofs erkennt; sie dreht sich langsam, ohne je ganz schmal zu werden
      const name = 'fund_' + p.waffe;
      if (!r.rects[name] && !r.addSprite(name, seitlich(p.waffe!, WAFFE_WEIT[p.waffe!]))) continue;
      const q = r.rects[name],
        w = { pistole: 0.95, flinte: 1.7, uzi: 1.1, plasma: 1.7, chaingun: 1.9, doppelflinte: 1.35, raketenwerfer: 1.9, plasmagewehr: 1.7, laser: 1.75, machete: 1.3, granatwerfer: 1.6, gravitation: 0.9, dumdum: 0.72, spreng: 0.95, superschrot: 0.95 }[p.waffe!];
      const c = lootColor(p);
      const turn = Math.cos(p.t * 1.3);
      r.world.billboard(q, rx, rz, p.x, y, p.z, w * Math.max(0.45, Math.abs(turn)), (w * q.h) / q.w, WHITE, WHITE, 1, 0, (0.45 + 0.4 * schein) * (p.waffe === 'plasmagewehr' ? 0.45 : 1), turn < 0);
      r.add.disc(rx, rz, p.x, y + 0.2, p.z, 0.8, c[0], c[1], c[2], (0.24 + 0.08 * Math.sin(p.t * 5)) * veil);
    } else if (p.kind === 'mun') {
      // (nicht `fund_`: Manche Munition heißt wie die Waffe, die sie verschießt)
      const name = 'schachtel_' + p.cal;
      if (!r.rects[name] && !r.addSprite(name, schachtel(p.cal!))) continue;
      const q = r.rects[name],
        w = ((p.zahl ?? 0) > KALIBER[p.cal!].box * 1.5 ? 0.5 : 0.4) * (p.cal === 'zelle' ? 0.74 : p.cal === 'rakete' ? 1.15 : p.cal === 'kristall' ? 0.8 : p.cal === 'granate' || p.cal === 'riss' ? 0.95 : p.cal === 'super' ? 0.9 : 1);
      const c = lootColor(p);
      r.world.billboard(q, rx, rz, p.x, y - 0.06, p.z, w, (w * q.h) / q.w, WHITE, WHITE, 1, 0, 0.1 + 0.4 * schein);
      r.add.disc(rx, rz, p.x, y + 0.14, p.z, 0.34, c[0], c[1], c[2], (0.18 + 0.06 * Math.sin(p.t * 5)) * veil);
    } else {
      // Kerne drehen sich nicht, sie pulsieren – so bleibt das Symbol lesbar (und auch von weitem muss es vor dunklem Glas stehen)
      const c = CORES[p.core!].col;
      const sz = (17 / 32) * (1.12 + 0.1 * Math.sin(p.t * 7));
      show(`b_kern_${p.core}${Math.floor(p.t * 6) & 1}`, sz, sz, 1, 0.1 + 0.25 * schein);
      r.add.disc(rx, rz, p.x, y + sz * 0.5, p.z, 0.5, c[0], c[1], c[2], (0.3 + 0.1 * Math.sin(p.t * 7)) * veil);
    }
    if (!p.orbit) r.shadows.floorDisc(p.x, A.surfaceAt(p.x, p.z) + 0.01, p.z, 0.2, 0, 0, 0, 0.4);
  }
}

/** So weit weg gezeichnet, dass sie so fein wird wie die übrige Beute */
const WAFFE_WEIT = { pistole: 150, flinte: 190, uzi: 150, plasma: 180, chaingun: 200, doppelflinte: 170, raketenwerfer: 190, plasmagewehr: 185, laser: 190, machete: 170, granatwerfer: 175, gravitation: 175, dumdum: 175, spreng: 175, superschrot: 175 } as const;

/** Lichtsäule über dem Altar, an dem ein Kern oder eine Waffe wartet: von überall im Hof zu sehen */
export function drawAltarBeam(g: Game, r: Renderer, cam: Camera, time: number, altar: Pickup): void {
  const A = g.arena;
  const c = lootColor(altar);
  const al = g.altar;
  const k = 0.75 + 0.25 * Math.sin(time * 6);
  const ay = A.baseAt(al.x, al.z);
  r.add.beam(al.x, ay + 0.5, al.z, al.x, ay + 9, al.z, cam.x, cam.y, cam.z, 0.2, c[0], c[1], c[2], 0.1 * k);
  r.add.beam(al.x, ay + 0.5, al.z, al.x, ay + 9, al.z, cam.x, cam.y, cam.z, 0.05, c[0], c[1], c[2], 0.38 * k);
}
