// Der Himmel über dem Sonnengrab. Was in seinem Bild wo liegt (gelesen wird es in gfx/himmel/sonnengrab.ts) – die Zeilen des Panoramas beginnen
// UNTEN Punkte unter dem Horizont:
//
//   Zeilen 0 ..            R, G = Nebel in zwei Farben, B = Staub, A = Sterne
//   Zeilen HOCH ..         R = Licht des Sternenbands und der Galaxien, G = seine Farbe, B = Trümmer (1–127 hinten, 128–255 vorn), A = Feuer darin
//   Zeilen 2 * HOCH ..     das Loch: erst wo der Strahl die Scheibe trifft (R = Abstand, G und B = Winkel, A = verschluckt), daneben sein zweiter
//                          Treffer (A = Lichtring); dann die Glut der Scheibe als Polarbild (R), darüber das Gesicht (R = Ton, G = Glut, A = da)
import { type Flaeche, HOCH, RUND, weich } from '../feld';
import { fratze, glut, strahl } from './loch';
import { FRATZE, GLUT_H, GLUT_W, LOCH_H, LOCH_W, UNTEN } from './masse';
import { truemmer } from './truemmer';
import { galaxien, milch, nebelA, nebelB, staub, sterne } from './weite';

export function sonnengrab(): Flaeche {
  const w = RUND,
    h = HOCH * 2 + LOCH_H;
  const d = new Uint8Array(w * h * 4);
  weich(d, 0, 0, (x, y) => nebelA(x, y - UNTEN));
  weich(d, 0, 1, (x, y) => nebelB(x, y - UNTEN));
  weich(d, 0, 2, (x, y) => staub(x, y - UNTEN));
  sterne((x, y, hell) => {
    const z = y + UNTEN;
    if (z < 0 || z >= HOCH) return;
    const i = (z * w + ((x + w) % w)) * 4 + 3;
    d[i] = Math.max(d[i], hell * 255);
  });
  for (let y = 0; y < HOCH; y++) {
    for (let x = 0; x < w; x++) {
      const [l, f] = galaxien(x, y - UNTEN);
      const m = milch(x, y - UNTEN);
      const i = ((y + HOCH) * w + x) * 4;
      d[i] = Math.min(1, l + 0.55 * m) * 255;
      d[i + 1] = (l > 0.02 ? f * Math.min(1, (l / (l + 0.3 * m)) * 1.2) : 0.3) * 255;
    }
  }
  truemmer((x, y, ebene, ton, licht) => {
    const i = ((y + HOCH) * w + x) * 4;
    d[i + 2] = ebene === 1 ? 1 + ton * 126 : 128 + ton * 127;
    d[i + 3] = licht;
  });
  for (let j = 0; j < LOCH_H; j++) {
    for (let i = 0; i < LOCH_W; i++) {
      const s = strahl(i + 0.5 - LOCH_W / 2, j + 0.5 - LOCH_H / 2);
      const z = ((2 * HOCH + j) * w + i) * 4;
      for (const [k, t] of [s.a, s.b].entries()) {
        if (!t) continue;
        const a = Math.floor(t[1] * 65535);
        d.set([1 + t[0] * 254, a >> 8, a & 255], z + k * LOCH_W * 4);
      }
      d[z + 3] = s.fort ? 255 : 0;
      d[z + LOCH_W * 4 + 3] = s.ring * 255;
    }
  }
  for (let j = 0; j < GLUT_H; j++) for (let i = 0; i < GLUT_W; i++) d[((2 * HOCH + j) * w + 2 * LOCH_W + i) * 4] = glut(i, j) * 255;
  for (let j = 0; j < FRATZE; j++) {
    for (let i = 0; i < FRATZE; i++) {
      const p = fratze(i, j);
      if (p) d.set([p[0] * 255, p[1] * 255, 0, 255], ((2 * HOCH + GLUT_H + j) * w + 2 * LOCH_W + i) * 4);
    }
  }
  return { w, h, d };
}
