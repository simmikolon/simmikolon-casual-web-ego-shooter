// Was vom Arsenal herumliegt und in der Anzeige steht: jede Waffe von der Seite, als Fundstück und klein als Zeichen am Gürtel, dazu die
// Schachteln mit Munition. Gezeichnet mit derselben Werkbank wie in der Hand, nur von weiter weg.
import { hex, type Pix, ramp } from '../../../gfx/pix';
import type { Kaliber, WaffenId } from '../../../game/data/arsenal';
import { rot, type M3, type V3 } from '../../puppe';
import { Bank, mitKorn, type Ort, type Stoff } from '../bank';
import { MESSING } from '../faust';
import * as CH from './chaingun';
import * as DF from './doppelflinte';
import * as FL from './flinte';
import * as PI from './pistole';
import * as PL from './plasma';
import { DUNKEL, OLIV } from './teile';
import * as UZ from './uzi';

/** Mündung nach links, ihre linke Seite zum Auge, ein wenig von oben */
const QUER: M3 = [[0, 0, 1], [0, 1, 0], [-1, 0, 0]];
const mal = (a: M3, b: M3): M3 => a.map((z) => [0, 1, 2].map((j) => z[0] * b[0][j] + z[1] * b[1][j] + z[2] * b[2][j])) as M3;

/** Eine Waffe von der Seite, `weit` cm entfernt: So groß wird sie (300 / weit Punkte je cm) */
export function seitlich(id: WaffenId, weit: number): Pix {
  return mitKorn(1, () => {
    const b = new Bank();
    const [lang, hoch] = { pistole: [PI.LANG, 4], flinte: [FL.LANG - 4, 2], uzi: [UZ.LANG, 5], plasma: [PL.LANG - 2, 3], chaingun: [CH.LANG, 3], doppelflinte: [DF.LANG, 3] }[id];
    const q: Ort = { m: mal(rot(0, -14, 0), QUER), o: [-lang / 2, hoch, weit] };
    if (id === 'pistole') PI.pistole(b, q, { schlitten: 0, magazin: 0, seite: -1 });
    else if (id === 'flinte') FL.flinte(b, q, { schaft: 0 });
    else if (id === 'plasma') PL.kanone(b, { ...q, o: [lang / 2, hoch, weit] }, { auf: 0, glut: 2, wirbel: 0, zelle: 0, voll: true });
    else if (id === 'chaingun') CH.chaingun(b, { ...q, o: [lang / 2, hoch, weit] }, { dreh: 0, heiss: 0, wach: false, gurt: true, kiste: [0, 0, 0], deckel: 0 });
    else if (id === 'doppelflinte') DF.doppelflinte(b, { ...q, o: [lang / 2, hoch, weit] }, { offen: 0, gespannt: true, drin: 0 });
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
        b.rohr(b.teil(q, FL.PATRONE, { group: 10 + i }), [x, -1, z], [x, 2.6, z], 0.85, 0.85, 10);
        b.rohr(b.teil(q, MESSING, { group: 10 + i }), [x, 2.4, z], [x, 3.5, z], 0.92, 0.92, 10);
      }
      return b.zeichne().pix;
    }
    if (k === 'zelle') {
      // zwei volle Zellen, eine steht, eine lehnt daran
      PL.zelle(b, { m: q.m, o: [-1.6, 4.6, 80] }, true, 0, 60);
      PL.zelle(b, { m: mal(q.m, rot(0, 0, -34)), o: [2.6, 3.2, 78] }, true, 1, 70);
      return b.zeichne().pix;
    }
    if (k === 'gurt') {
      // die Kiste der Chaingun, das Ende des Gurts hängt heraus
      CH.kiste(b, { m: rot(38, -20, 0), o: [0, 0, 100] }, [7.4, 10.2, -7.6], true);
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
