// Der Himmel über dem Corvin Tower: derselbe wie über dem Klosterhof (Mond, Wolken, Polarlicht), nur steht darunter eine Stadt aus
// Hochhäusern, in denen noch Licht brennt.
import { mulberry32 } from '../../core/util';
import { type Flaeche, RUND } from './feld';
import { kloster } from './kloster';

type Setze = (x: number, y: number, ebene: 1 | 2, ton: number, fenster: number) => void;

function skyline(setze: Setze): void {
  const r = mulberry32(3030);
  // drei Reihen, von hinten nach vorn immer breiter; vorn sind sie dunkler und haben größere Fenster
  for (const [hoch, streuung, breit, ton] of [[30, 62, 16, 0.3], [22, 52, 24, 0.16], [10, 34, 34, 0.04]]) {
    for (let x = 0; x < RUND; ) {
      const w = Math.round(breit * (0.6 + r() * 0.9)),
        h = Math.round(hoch + streuung * r() ** 1.7);
      const voll = 0.2 + r() * 0.45,
        stufe = r() < 0.4 ? Math.round(h * (0.65 + r() * 0.2)) : h;
      const fx = r() < 0.5 ? 3 : 4,
        fy = r() < 0.5 ? 4 : 3;
      for (let i = 0; i < w && x + i < RUND; i++) {
        const top = i < w * 0.2 || i > w * 0.8 ? stufe : h;
        for (let y = 0; y < top; y++) {
          const rand = i === 0 || i === w - 1 || y === top - 1;
          const fenster = !rand && i % fx !== 0 && y % fy >= 2 && y < top - 3;
          // (Licht brennt geschossweise: mal eine ganze Reihe, mal einzelne Räume)
          const s = Math.sin((x + Math.floor(i / fx)) * 91.7 + Math.floor(y / fy) * 47.3) * 9173.1;
          const an = fenster && s - Math.floor(s) < voll;
          setze(x + i, y, 1, rand ? ton + 0.24 : ton, an ? 90 + ((s * 7) & 127) : 0);
        }
      }
      // Antenne mit einem Licht an der Spitze
      if (r() < 0.3) for (let y = h; y < h + 12; y++) setze(Math.min(RUND - 1, x + (w >> 1)), y, 1, 0.3, y === h + 11 ? 255 : 0);
      x += w + (r() < 0.35 ? Math.round(r() * 9) : 0);
    }
  }
}

export const stadt = (): Flaeche => kloster(skyline);
