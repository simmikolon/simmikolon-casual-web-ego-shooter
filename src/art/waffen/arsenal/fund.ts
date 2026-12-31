// Was vom Arsenal herumliegt und in der Anzeige steht: jede Waffe von der Seite, als Fundstück und klein als Zeichen am Gürtel, dazu die
// Schachteln mit Munition. Gezeichnet mit derselben Werkbank wie in der Hand, nur von weiter weg.
import { type Col, emi, hex, Pix, ramp } from '../../../gfx/pix';
import type { Kaliber, Sorte, WaffenId } from '../../../game/data/arsenal';
import { rot, type M3, type V3 } from '../../puppe';
import { Bank, mitKorn, type Ort, type Stoff } from '../bank';
import { MESSING } from '../faust';
import * as CH from './chaingun';
import * as DF from './doppelflinte';
import * as FL from './flinte';
import * as GW from './granatwerfer';
import * as LA from './laser';
import * as MA from './machete';
import { dumdum, flintenpatrone, SCHROT } from './munition';
import * as PI from './pistole';
import * as PL from './plasma';
import * as PG from './plasmagewehr';
import * as RW from './raketenwerfer';
import { DUNKEL, OLIV } from './teile';
import * as UZ from './uzi';

/** Mündung nach links, ihre linke Seite zum Auge, ein wenig von oben */
const QUER: M3 = [[0, 0, 1], [0, 1, 0], [-1, 0, 0]];
const mal = (a: M3, b: M3): M3 => a.map((z) => [0, 1, 2].map((j) => z[0] * b[0][j] + z[1] * b[1][j] + z[2] * b[2][j])) as M3;

/** Eine Waffe von der Seite, `weit` cm entfernt: So groß wird sie (300 / weit Punkte je cm) */
export function seitlich(id: WaffenId, weit: number): Pix {
  // (Gravitationsgranaten sind keine Waffe, die herumliegt, sondern das, was hineinkommt: eine einzelne, groß und schräg)
  if (id === 'gravitation') return mitKorn(1, () => {
    const b = new Bank();
    GW.patrone(b, { m: mal(mal(rot(0, -16, 0), QUER), rot(-24, 0, 0)), o: [5, -2.4, weit * 0.42] }, 'riss', 60);
    return b.zeichne().pix;
  });
  // (und so auch, was sonst in die Waffen passt, die er schon hat)
  if (id === 'dumdum' || id === 'spreng' || id === 'superschrot') return mitKorn(1, () => {
    const b = new Bank();
    const m = mal(mal(rot(0, -16, 0), QUER), rot(-24, 0, 0)),
      z = weit * 0.42;
    if (id === 'dumdum') dumdum(b, { m, o: [4.4, -2, z] }, [0, 0, 0], [0, 0, 1], 60, 1.6);
    else if (id === 'spreng') flintenpatrone(b, { m, o: [5, -2.4, z] }, [0, 0, 0], [0, 0, 1], 'spreng', 60, 1.5);
    else for (const [i, y] of [1.8, -1.8].entries()) flintenpatrone(b, { m, o: [5, -2.4, z] }, [0, y, i * 1.2], [0, 0, 1], 'super', 60 + i * 10, 1.6);
    return b.zeichne().pix;
  });
  return mitKorn(1, () => {
    const b = new Bank();
    const [lang, hoch] = { pistole: [PI.LANG, 4], flinte: [FL.LANG - 4, 2], uzi: [UZ.LANG, 5], plasma: [PL.LANG - 2, 3], chaingun: [CH.LANG, 3], doppelflinte: [DF.LANG, 3], raketenwerfer: [RW.LANG, 3], plasmagewehr: [PG.LANG, 4], laser: [LA.LANG, 2], machete: [MA.LANG - 10, 1], granatwerfer: [GW.LANG, 4] }[id];
    const q: Ort = { m: mal(rot(0, -14, 0), QUER), o: [-lang / 2, hoch, weit] };
    if (id === 'pistole') PI.pistole(b, q, { schlitten: 0, magazin: 0, seite: -1 });
    else if (id === 'flinte') FL.flinte(b, q, { schaft: 0 });
    else if (id === 'plasma') PL.kanone(b, { ...q, o: [lang / 2, hoch, weit] }, { auf: 0, glut: 2, wirbel: 0, zelle: 0, voll: true });
    else if (id === 'chaingun') CH.chaingun(b, { ...q, o: [lang / 2, hoch, weit] }, { dreh: 0, heiss: 0, wach: false, gurt: true, kiste: [0, 0, 0], deckel: 0 });
    else if (id === 'doppelflinte') DF.doppelflinte(b, { ...q, o: [lang / 2, hoch, weit] }, { offen: 0, gespannt: true, drin: 0 });
    else if (id === 'raketenwerfer') RW.werfer(b, { ...q, o: [lang / 2, hoch, weit] }, { voll: [0, 1, 2, 3, 4], dreh: 0, glut: 0 });
    else if (id === 'granatwerfer') GW.granatwerfer(b, { ...q, o: [lang / 2, hoch, weit] }, { voll: [0, 1, 2, 3, 4, 5], dreh: 0, aus: 0 });
    else if (id === 'plasmagewehr') PG.gewehr(b, { ...q, o: [lang / 2, hoch, weit] }, { glut: 2, wirbel: 0, zelle: 0, voll: true });
    else if (id === 'laser') LA.strahler(b, { ...q, o: [lang / 2, hoch, weit] }, { auf: 0.4, glut: 2, wirbel: 0, kristall: 0, voll: true });
    else if (id === 'machete') MA.machete(b, q, 0);
    else UZ.uzi(b, q, { verschluss: 0, magazin: 0, seite: -1 });
    return b.zeichne().pix;
  });
}

const PAPPE: Stoff = { ramp: ramp('#1a0f08', '#38220f', '#5e3c1c', '#8a5f30', '#b58a4e', '#dcb778'), blank: 0.15 };

/** Eine Schachtel voll Munition */
export function schachtel(k: Kaliber): Pix {
  return mitKorn(1, () => {
    const b = new Bank();
    const q: Ort = { m: rot(-24, -20, 0), o: [0, 0, 80] };
    const weiss = hex('#e6dcc0');
    if (k === 'schrot') {
      // offene Pappschachtel, darin stehen die Patronen mit dem Messing nach oben
      const p = b.teil(q, PAPPE, { group: 1 });
      b.quader(p, -4, 4, -3.2, 1.2, -2.4, 2.4);
      const innen = b.teil(q, DUNKEL, { group: 1 });
      b.quader(innen, -3.6, 3.6, 1.1, 1.25, -2, 2);
      b.strich(p, [-3.6, -0.4, -2.4], [3.6, -0.4, -2.4], 0, weiss);
      b.strich(p, [-3.6, -1.6, -2.4], [3.6, -1.6, -2.4], -2);
      for (let i = 0; i < 4; i++) for (const z of [1, -1]) {
        const x = -2.7 + i * 1.8;
        b.rohr(b.teil(q, SCHROT, { group: 10 + i }), [x, -1, z], [x, 2.6, z], 0.85, 0.85, 10);
        b.rohr(b.teil(q, MESSING, { group: 10 + i }), [x, 2.4, z], [x, 3.5, z], 0.92, 0.92, 10);
      }
      return b.zeichne().pix;
    }
    if (k === 'dumdum' || k === 'spreng') {
      // dieselbe Pappschachtel, nur stehen sie darin mit der Spitze nach oben: So sieht man, was es ist
      const p = b.teil(q, PAPPE, { group: 1 });
      b.quader(p, -4, 4, -3.2, 0.6, -2.4, 2.4);
      b.quader(b.teil(q, DUNKEL, { group: 1 }), -3.6, 3.6, 0.5, 0.65, -2, 2);
      b.strich(p, [-3.6, -0.6, -2.4], [3.6, -0.6, -2.4], 0, weiss);
      b.strich(p, [-3.6, -1.8, -2.4], [3.6, -1.8, -2.4], -2);
      if (k === 'spreng') for (let i = 0; i < 4; i++) for (const z of [1, -1]) flintenpatrone(b, q, [-2.7 + i * 1.8, -2.2, z], [0, 1, 0], 'spreng', 10 + i, 0.85);
      else for (let i = 0; i < 4; i++) for (const z of [1, -1]) dumdum(b, q, [-2.7 + i * 1.8, -1.6, z], [0, 1, 0], 10 + i, 0.86);
      return b.zeichne().pix;
    }
    if (k === 'super') {
      // zwei dicke Patronen, die eine lehnt an der anderen, das Messing nach oben
      const auf = (w: number): V3 => [Math.sin(w), -Math.cos(w), 0];
      flintenpatrone(b, q, [-2.3, 4.4, 0], auf(-0.08), 'super', 60, 1.75);
      flintenpatrone(b, q, [3, 3.6, -1.4], auf(-0.5), 'super', 80, 1.75);
      return b.zeichne().pix;
    }
    if (k === 'zelle') {
      // zwei volle Zellen, eine steht, eine lehnt daran
      PL.zelle(b, { m: q.m, o: [-1.6, 4.6, 80] }, true, 0, 60);
      PL.zelle(b, { m: mal(q.m, rot(0, 0, -34)), o: [2.6, 3.2, 78] }, true, 1, 70);
      return b.zeichne().pix;
    }
    if (k === 'kristall') {
      // drei Kristalle, die Spitzen nach oben, gespreizt wie Finger
      for (const [w, x, y, z] of [[-26, -1.6, 4, 82], [30, 2, 3.6, 80], [4, 0.2, 5.4, 76]]) LA.kristall(b, { m: mal(q.m, rot(0, 0, w)), o: [x + Math.sin((w * Math.PI) / 180) * 2, y, z] }, true, 60 + w);
      return b.zeichne().pix;
    }
    if (k === 'gurt') {
      // die Kiste der Chaingun, das Ende des Gurts hängt heraus
      CH.kiste(b, { m: rot(38, -20, 0), o: [0, 0, 100] }, [7.4, 10.2, -7.6], true);
      return b.zeichne().pix;
    }
    if (k === 'granate' || k === 'riss') {
      // drei Patronen, die Spitzen nach oben, dicht beisammen
      const auf = (w: number): M3 => {
        const s = Math.sin(w),
          c = Math.cos(w);
        return [[c, -s, 0], [0, 0.3, -0.95], [s, c * 0.95, 0.3]];
      };
      for (const [i, [w, x, z]] of [[-0.06, -2.4, 80], [0.08, 2.2, 79], [0, 0, 74]].entries()) GW.patrone(b, { m: auf(w), o: [x, -5, z] }, k === 'riss' ? 'riss' : 'splitter', 60 + i * 20);
      return b.zeichne().pix;
    }
    if (k === 'rakete') {
      // zwei Raketen, die Spitzen nach oben, eine lehnt an der anderen
      const auf = (w: number): M3 => {
        const s = Math.sin(w),
          c = Math.cos(w);
        return [[c, -s, 0], [0, 0, -1], [s, c, 0]];
      };
      RW.rakete(b, { m: auf(-0.12), o: [-2, -7, 82] }, 60, 0.9);
      RW.rakete(b, { m: auf(0.42), o: [0.6, -7, 76] }, 80, 0.9);
      return b.zeichne().pix;
    }
    // eine Blechkiste, davor drei lose Patronen
    const kiste = b.teil(q, OLIV, { group: 1 });
    b.quader(kiste, -4, 4, -3, 2, -1.6, 2.6);
    b.quader(kiste, -4.3, 4.3, 1.6, 2.8, -1.9, 2.9);
    b.quader(b.teil(q, OLIV, { group: 2 }), -1.6, 1.6, 2.8, 3.4, 0, 0.8);
    b.quader(b.teil(q, DUNKEL, { group: 3 }), -0.7, 0.7, 0.4, 2.2, -2.2, -1.9);
    b.strich(kiste, [-3.4, -0.2, -1.6], [3.4, -0.2, -1.6], 0, hex('#e8b64c'));
    b.strich(kiste, [-3.4, -0.7, -1.6], [3.4, -0.7, -1.6], 0, hex('#e8b64c'));
    for (const [x, z, w] of [[-2.6, -3.4, 0.5], [0.4, -3.9, -0.3], [2.8, -3.2, 0.9]]) {
      const d: V3 = [Math.cos(w), 0, Math.sin(w)];
      const p = (t: number): V3 => [x + d[0] * t, -2.5, z + d[2] * t];
      b.rohr(b.teil(q, MESSING, { group: 20 }), p(-1.3), p(0.6), 0.55, 0.55, 8);
      b.rohr(b.teil(q, MESSING, { group: 20 }), p(0.6), p(1.5), 0.5, 0.2, 8);
    }
    return b.zeichne().pix;
  });
}

/** So viele Bilder hat eine Granate, die sich überschlägt; im ersten liegt sie */
export const FLUG_GRANATE = 8;
export function granateImFlug(f: number, sorte: Sorte): Pix {
  return mitKorn(1, () => {
    const b = new Bank();
    const m = mal(mal(rot(0, -16, 0), QUER), rot(0, 0, (f / FLUG_GRANATE) * 360 + 6));
    GW.geschoss(b, { m, o: [0, 0, 74] }, sorte, 60);
    return b.zeichne().pix;
  });
}

/** So viele Bilder hat die geworfene Machete auf eine Umdrehung; sie dreht sich in der Bildebene, damit man die Klinge immer ganz sieht */
export const FLUG_MACHETE = 12;
export function macheteImFlug(f: number): Pix {
  const N = 96,
    M = N / 2;
  const { pix, x: x0, y: y0 } = mitKorn(1, () => {
    const b = new Bank();
    const m = mal(mal(rot(0, -14, 0), QUER), rot(0, 0, (f / FLUG_MACHETE) * 360));
    // (um ihre Mitte, nicht um den Griff)
    const [x, y] = [0, 1].map((i) => -m[2][i] * (MA.LANG / 2 - 10));
    MA.machete(b, { m, o: [x, y, 215] }, 0);
    return b.zeichne();
  });
  const p = new Pix(N, N);
  for (let y = 0; y < pix.h; y++) for (let x = 0; x < pix.w; x++) {
    const u = x + x0 + M,
      v = y + y0 + M;
    if (u >= 0 && v >= 0 && u < N && v < N) p.d.set(pix.d.subarray((y * pix.w + x) * 4, (y * pix.w + x + 1) * 4), (v * N + u) * 4);
  }
  return p;
}

/** So viele Bilder hat das Feuer einer Rakete */
export const FLUG_RAKETE = 3;
const STRAHL: Col[] = ['#7a2c06', '#d0640e', '#f8a832', '#ffe28a', '#fffbe6'].map((c) => emi(c));
/** Eine Rakete, die davonfliegt: von hinten, die Flossen gespreizt, in der Mitte brennt der Motor */
export function raketeImFlug(f: number): Pix {
  const N = 40,
    M = N / 2;
  const { pix, x: x0, y: y0 } = mitKorn(1, () => {
    const b = new Bank();
    RW.rakete(b, { m: rot(4, -6, 20), o: [0, 0, 66] }, 60, 1.7);
    return b.zeichne();
  });
  const p = new Pix(N, N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const u = x - M - x0,
      v = y - M - y0;
    if (u >= 0 && v >= 0 && u < pix.w && v < pix.h) p.d.set(pix.d.subarray((v * pix.w + u) * 4, (v * pix.w + u + 1) * 4), (y * N + x) * 4);
    // das Feuer: ein greller Kern, zerrissene Zungen
    const dx = x + 0.5 - M,
      dy = y + 0.5 - M,
      a = Math.atan2(dy, dx),
      d = Math.hypot(dx, dy);
    const q = (6.6 + 2.2 * Math.sin(a * 5 + f * 2.1) + 1.4 * Math.sin(a * 3 - f * 1.7) - d) * 0.75;
    if (q > 0) p.set(x, y, STRAHL[Math.min(4, Math.floor(q))]);
  }
  return p;
}
