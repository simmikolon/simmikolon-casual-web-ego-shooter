// Der Himmel über dem Rabenstein. Was in seinem Bild wo liegt (gelesen wird es in gfx/himmel/rabenstein.ts):
//
//   Zeilen 0 ..            das Panorama: R = Regenschleier, B = Horizont (1–127 hinten, 128–255 vorn), A = Fenster
//   Zeilen HOCH ..         R = Wolkendecke rundum, G = der Wirbel um das Auge als Polarbild (x = Winkel, y = Logarithmus des Abstands)
//   Zeilen 2 * HOCH ..     die Regenbogenhaut (R = Gestein, G = Glut in den Rinnen, A = da), dann der Henker in zwei Haltungen (R = Ton, G = Augen, A = da)
import { type Flaeche, HOCH, RUND, weich } from '../feld';
import { henker } from './henker';
import { iris } from './iris';
import { land } from './land';
import { HENKER_H, HENKER_W, IRIS } from './masse';
import { decke, schleier, wirbel } from './sturm';

export function rabenstein(): Flaeche {
  const w = RUND,
    h = HOCH * 2 + HENKER_H;
  const d = new Uint8Array(w * h * 4);
  land((x, y, ebene, ton, licht) => {
    const i = (y * w + x) * 4;
    d[i + 2] = ebene === 1 ? 1 + ton * 126 : 128 + ton * 127;
    d[i + 3] = licht;
  });
  weich(d, 0, 0, schleier);
  weich(d, HOCH, 0, decke);
  weich(d, HOCH, 1, wirbel);
  for (let j = 0; j < IRIS; j++) {
    for (let i = 0; i < IRIS; i++) {
      const p = iris(i, j);
      if (p) d.set([p.hell * 255, p.glut * 255, 0, 255], ((2 * HOCH + j) * w + i) * 4);
    }
  }
  henker((k, x, y, ton, licht) => d.set([ton * 255, licht, 0, 255], ((2 * HOCH + y) * w + IRIS + k * HENKER_W + x) * 4));
  return { w, h, d };
}
