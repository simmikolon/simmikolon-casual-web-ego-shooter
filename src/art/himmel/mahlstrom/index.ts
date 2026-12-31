// Der Himmel über dem Mahlstrom. Was in seinem Bild wo liegt (gelesen wird es in gfx/himmel/mahlstrom.ts):
//
//   Zeilen 0 ..            das Panorama: R = Stern, G = seine eigene Zahl, B = Horizont (1–127 hinten, 128–255 vorn), A = Fenster
//   Zeilen HOCH ..         R = die Arme des Wirbels, abgewickelt (x = einmal herum, y = von innen nach außen), G = Schlieren im Wasser, B = Sternenband,
//                          A = Bänke in der Ferne
//   Zeilen 2 * HOCH ..     nebeneinander: der Mond (R = Gestein, A = da), dann die Wracks (R = Ton, G = Licht, A = da)
import { type Flaeche, HOCH, RUND, weich } from '../feld';
import { sterne } from '../kloster/sterne';
import { baenke, band } from '../kloster/wolken';
import { grund, wracks } from './grund';
import { MOND, WRACK_H } from './masse';
import { mond } from './mond';
import { arme, schlieren } from './wasser';

export function mahlstrom(): Flaeche {
  const w = RUND,
    h = HOCH * 2 + WRACK_H;
  const d = new Uint8Array(w * h * 4);
  const an = (x: number, y: number): number => (y * w + (((x % w) + w) % w)) * 4;
  sterne((x, y, hell, eigen) => {
    if (y < 0 || y >= HOCH) return;
    const i = an(x, y);
    if (d[i] >= hell * 255) return;
    d[i] = hell * 255;
    d[i + 1] = eigen * 255;
  });
  grund((x, y, ebene, ton, licht) => {
    const i = an(x, y);
    d[i + 2] = ebene === 1 ? 1 + ton * 126 : 128 + ton * 127;
    d[i + 3] = licht;
  });
  weich(d, HOCH, 0, arme);
  weich(d, HOCH, 1, schlieren);
  weich(d, HOCH, 2, band);
  weich(d, HOCH, 3, baenke);
  for (let j = 0; j < MOND; j++) {
    for (let i = 0; i < MOND; i++) {
      const m = mond(i, j);
      if (m >= 0) d.set([m * 255, 0, 0, 255], an(i, 2 * HOCH + j));
    }
  }
  wracks((x, y, ton, licht) => d.set([ton * 255, licht, 0, 255], an(MOND + x, 2 * HOCH + y)));
  return { w, h, d };
}
