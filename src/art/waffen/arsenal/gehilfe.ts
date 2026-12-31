// Der Gehilfe: ein Worker, der die Haltungen der klassischen Waffen zeichnet, die das Spiel bestellt (vorrat.ts), eine nach der anderen.
import { type Ansicht, nameVon, zeichne } from './arsenal';
import type { Lieferung } from './vorrat';

onmessage = ({ data }: MessageEvent<Ansicht>) => {
  const z = zeichne(data);
  const lieferung: Lieferung = [nameVon(data), z];
  postMessage(lieferung, { transfer: [z.bild.pix.d.buffer as ArrayBuffer] });
};
