// Der Himmel über dem Klosterhof. Was in seinem Bild wo liegt (zwischen den Zeilen vermittelt der Shader, gfx/himmel/kloster.ts):
//
//   Zeilen 0 ..            das Panorama: R = Stern, G = seine eigene Zahl, B = Stadt (1–127 hinten, 128–255 vorn), A = Fenster
//   Zeilen HOCH ..         R = Wolkenfetzen, G = Bänke in der Ferne, B = Sternenband
//   Zeilen 2 * HOCH ..     der Mond, heil (R = Gestein, G = wann es umspringt, A = da) und offen (R = Gestein, G = Glut, A = da), dann die Gesichter (R)
import { type Flaeche, HOCH, RUND, weich } from '../feld';
import { gesicht } from './gesicht';
import { GESICHT_H, GESICHT_W, GESICHTER, MOND } from './masse';
import { mond } from './mond';
import { stadt } from './stadt';
import { sterne } from './sterne';
import { baenke, band, fetzen } from './wolken';

export function kloster(unten: typeof stadt = stadt): Flaeche {
  const w = RUND,
    h = HOCH * 2 + MOND;
  const d = new Uint8Array(w * h * 4);
  const an = (x: number, y: number): number => (y * w + (((x % w) + w) % w)) * 4;
  sterne((x, y, hell, eigen) => {
    if (y < 0 || y >= HOCH) return;
    const i = an(x, y);
    if (d[i] >= hell * 255) return;
    d[i] = hell * 255;
    d[i + 1] = eigen * 255;
  });
  unten((x, y, ebene, ton, fenster) => {
    const i = an(x, y);
    d[i + 2] = ebene === 1 ? 1 + ton * 126 : 128 + ton * 127;
    d[i + 3] = fenster;
  });
  // Bänke und Sternenband sind weich: gerechnet wird nur jeder vierte Punkt
  weich(d, HOCH, 1, baenke);
  weich(d, HOCH, 2, band);
  for (let y = 0; y < HOCH; y++) for (let x = 0; x < w; x++) d[((y + HOCH) * w + x) << 2] = fetzen(x, y) * 255;
  for (let j = 0; j < MOND; j++) {
    for (let i = 0; i < MOND; i++) {
      const m = mond(i, j);
      d.set([Math.max(0, m.heil) * 255, m.ab * 255, 0, m.heil < 0 ? 0 : 255], an(i, 2 * HOCH + j));
      d.set([Math.max(0, m.offen) * 255, m.glut * 255, 0, m.offen < 0 ? 0 : 255], an(MOND + i, 2 * HOCH + j));
    }
  }
  for (let k = 0; k < GESICHTER; k++) for (let j = 0; j < GESICHT_H; j++) for (let i = 0; i < GESICHT_W; i++) d[an(2 * MOND + k * GESICHT_W + i, 2 * HOCH + j)] = (gesicht(k, i, j) * 0.5 + 0.5) * 255;
  return { w, h, d };
}
