// Der Himmel über der Glutkrypta. Was in seinem Bild wo liegt (gelesen wird es in gfx/himmel/krypta.ts):
//
//   Zeilen 0 ..            das Panorama: R = Stern, G = seine eigene Zahl, B = Horizont (1–127 hinten, 128–255 vorn), A = Licht darin (unter 128 brennt
//                          es immer, darüber glimmt es erst im Blutmond)
//   Zeilen HOCH ..         R = Aschewolken, G = Qualm, B = Flammen (diese beiden wiederholen sich auch in der Höhe)
//   Zeilen 2 * HOCH ..     der Mond mit seinen Trümmern (R = Gestein, G = Gestein im Blutmond, B = Glut, A = wann es umspringt), dann die Gesichter (R)
import { mulberry32 } from '../../../core/util';
import { type Flaeche, HOCH, RUND, weich } from '../feld';
import { asche, flammen, KACHEL, qualm } from './asche';
import { gesicht } from './gesicht';
import { koenige } from './koenige';
import { GESICHT_H, GESICHT_W, GESICHTER, MOND_H, MOND_W } from './masse';
import { mond } from './mond';

export function krypta(): Flaeche {
  const w = RUND,
    h = HOCH * 2 + MOND_H;
  const d = new Uint8Array(w * h * 4);
  // Sterne: nur wenige, die Asche verschluckt die übrigen
  const r = mulberry32(17);
  for (let n = 0; n < 620; n++) {
    const i = (Math.floor(40 + r() * (HOCH - 42)) * w + Math.floor(r() * w)) * 4;
    d[i] = (0.16 + 0.7 * r() ** 4) * 255;
    d[i + 1] = r() * 255;
  }
  koenige((x, y, ebene, ton, licht) => {
    const i = (y * w + x) * 4;
    d[i + 2] = ebene === 1 ? 1 + ton * 126 : 128 + ton * 127;
    d[i + 3] = licht;
  });
  weich(d, HOCH, 0, asche);
  for (let y = 0; y < HOCH; y++) {
    for (let x = 0; x < KACHEL; x++) {
      const q = qualm(x, y) * 255,
        f = flammen(x, y) * 255;
      for (let i = ((y + HOCH) * w + x) * 4, ende = i + w * 4; i < ende; i += KACHEL * 4) {
        d[i + 1] = q;
        d[i + 2] = f;
      }
    }
  }
  const m = mond();
  for (let j = 0; j < MOND_H; j++) d.set(m.d.subarray(j * MOND_W * 4, (j + 1) * MOND_W * 4), (2 * HOCH + j) * w * 4);
  for (let k = 0; k < GESICHTER; k++) {
    for (let j = 0; j < GESICHT_H; j++) for (let i = 0; i < GESICHT_W; i++) d[((2 * HOCH + j) * w + MOND_W + k * GESICHT_W + i) * 4] = (gesicht(k, i, j) * 0.5 + 0.5) * 255;
  }
  return { w, h, d };
}
