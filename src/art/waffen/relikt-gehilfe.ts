// Der Gehilfe: ein Worker, der zeichnet, was das Spiel bestellt (relikt-vorrat.ts), eines nach dem anderen: eine Waffe oder den Arm
// für den Schub.
import { schluessel, zeichne } from './relikt';
import type { Auftrag, Lieferung } from './relikt-vorrat';
import { armName, zeichneArm } from './schubarm';

onmessage = ({ data }: MessageEvent<Auftrag>) => {
  if ('glut' in data) {
    const arm = zeichneArm(data);
    const lieferung: Lieferung = [armName(data), arm];
    postMessage(lieferung, { transfer: arm.map((b) => b.pix.d.buffer as ArrayBuffer) });
    return;
  }
  const l = zeichne(data);
  const lieferung: Lieferung = [schluessel(data), l];
  const alle = [l.leib, ...(l.frei ? [l.frei] : []), l.magazin, l.glut, ...l.kopf, ...l.blatt, ...l.ampulle];
  postMessage(lieferung, { transfer: alle.map((b) => b.pix.d.buffer as ArrayBuffer) });
};
