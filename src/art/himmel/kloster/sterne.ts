// Sterne: ausgewürfelt statt ausgerechnet, viele matte, wenige helle, und dichter im Sternenband.
import { mulberry32 } from '../../../core/util';
import { HOCH, RUND } from '../feld';
import { band } from './wolken';

const ANZAHL = 1500;

/** setzt sie über `setze(x, y, Helligkeit 0..1, eigene Zahl 0..1)`; an der Zahl hängen Farbe und Funkeln */
export function sterne(setze: (x: number, y: number, hell: number, eigen: number) => void): void {
  const r = mulberry32(7);
  for (let n = 0; n < ANZAHL; n++) {
    let x = 0,
      y = 0;
    // (im Band darf fast jeder stehen, außerhalb nur jeder dritte)
    do {
      x = Math.floor(r() * RUND);
      y = Math.floor(12 + r() * (HOCH - 14));
    } while (r() > 0.3 + band(x, y) * 1.3);
    const hell = 0.16 + 0.84 * r() ** 4.5,
      eigen = r();
    setze(x, y, hell, eigen);
    if (hell > 0.76) {
      // die hellen strahlen über Kreuz
      const arm = hell > 0.93 ? 2 : 1;
      for (let k = 1; k <= arm; k++) for (const [i, j] of [[k, 0], [-k, 0], [0, k], [0, -k]]) setze(x + i, y + j, (hell * 0.42) / k, eigen);
    }
  }
}
