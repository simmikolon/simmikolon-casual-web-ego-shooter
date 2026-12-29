// Der Gehilfe: ein Worker, der alle Waffen im feinen Korn zeichnet und Bild für Bild hinüberschickt (vorrat.ts). Danach geht er.
import { koerne } from './bank';
import { type Sendung, WAFFEN } from './vorrat';

koerne(1);
WAFFEN.forEach((waffe, nr) =>
  waffe.alle((key, { pix, x, y }) => {
    const s: Sendung = [nr, key, x, y, pix.w, pix.h, pix.d];
    postMessage(s, { transfer: [pix.d.buffer] });
  }),
);
close();
