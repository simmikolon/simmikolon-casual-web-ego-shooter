// Der Gehilfe: ein Worker, der zeichnet, was das Spiel bestellt (relikt-vorrat.ts), eines nach dem anderen.
import { type Gestalt, schluessel, zeichne } from './relikt';
import type { Lieferung } from './relikt-vorrat';

onmessage = ({ data }: MessageEvent<Gestalt>) => {
  const l = zeichne(data);
  const lieferung: Lieferung = [schluessel(data), l];
  const alle = [l.leib, l.magazin, l.glut, ...l.kopf, ...l.blatt, ...l.ampulle];
  postMessage(lieferung, { transfer: alle.map((b) => b.pix.d.buffer as ArrayBuffer) });
};
