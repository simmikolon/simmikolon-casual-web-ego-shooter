// Der Vorrat des Relikts: Jede Gestalt (relikt.ts) wird einmal gezeichnet und dann aufgehoben. Das dauert knapp eine Zehntelsekunde, und das merkte
// man im Spiel – darum zeichnet ein Gehilfe (ein Worker) auf einem anderen Kern. Bis er fertig ist, behält der Spieler in der Hand, was
// er hat; nur die allererste Waffe zeichnet das Spiel selbst.
import { Pix } from '../../gfx/pix';
import type { Bild } from './bank';
import { type Gestalt, type Lagen, schluessel, zeichne } from './relikt';
import { type Arm, armName } from './schubarm';

export type Auftrag = Gestalt | Arm;
/** Was der Gehilfe schickt: eine Waffe, oder die Bilder des Arms. (Was hinübergeht, verliert seine Klasse: Pix entsteht hier neu.) */
export type Lieferung = [key: string, was: Lagen | Bild[]];

const fertig = new Map<string, Lagen>();
const arme = new Map<string, Bild[]>();
const bestellt = new Set<string>();
let gehilfe: Worker | null = null;

const neu = (b: Bild): Bild => ({ pix: new Pix(b.pix.w, b.pix.h, b.pix.d), x: b.x, y: b.y });
function schickeLos(): Worker | null {
  if (gehilfe || typeof Worker === 'undefined') return gehilfe;
  gehilfe = new Worker(new URL('./relikt-gehilfe.ts', import.meta.url), { type: 'module' });
  gehilfe.onmessage = ({ data: [key, l] }: MessageEvent<Lieferung>) => {
    if (Array.isArray(l)) arme.set(key, l.map(neu));
    else fertig.set(key, { ...l, leib: neu(l.leib), frei: l.frei && neu(l.frei), magazin: neu(l.magazin), glut: neu(l.glut), kopf: l.kopf.map(neu), blatt: l.blatt.map(neu), ampulle: l.ampulle.map(neu) });
  };
  return gehilfe;
}

/** Diese Gestalt, sobald es sie gibt. `gleich`: nicht warten, sondern selbst zeichnen */
export function lagen(g: Gestalt, gleich = false): Lagen | null {
  const key = schluessel(g);
  const da = fertig.get(key);
  if (da) return da;
  const w = gleich ? null : schickeLos();
  if (!w) {
    const l = zeichne(g);
    fertig.set(key, l);
    return l;
  }
  if (!bestellt.has(key)) {
    bestellt.add(key);
    w.postMessage(g);
  }
  return null;
}

/** Der Arm für den Schub, sobald er gezeichnet ist */
export function armBild(a: Arm): Bild[] | null {
  const key = armName(a);
  const da = arme.get(key);
  if (da || bestellt.has(key)) return da ?? null;
  bestellt.add(key);
  schickeLos()?.postMessage(a);
  return null;
}
