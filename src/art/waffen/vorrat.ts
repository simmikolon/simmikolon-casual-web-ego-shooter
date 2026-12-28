// Zeichnet alle Bilder der Waffen, bevor man sie braucht: sonst ruckelte es bei jedem, das zum ersten Mal kommt.
//
// Im groben Korn geschieht das nebenbei, eines nach dem anderen. Im feinen dauert ein Bild viermal so lang, das merkte man im
// Spiel – darum zeichnet dort ein Gehilfe (gehilfe.ts, ein Worker) auf einem anderen Kern und schickt herüber, was fertig ist.
// Was man früher braucht, zeichnet das Spiel weiterhin selbst (waffe.ts): Es ist dasselbe Bild.
import { Pix } from '../../gfx/pix';
import { ADLER } from './adler-ablauf';
import { LINKE } from './adler-doppel';
import { koerne, type Korn } from './bank';
import { KEILER, KEILER_BLANK } from './keiler-ablauf';
import { vorrat as funde } from './munition';
import { WESPE } from './wespe-ablauf';
import * as WESPEN from './wespe-doppel';

interface Lager {
  vorrat(): boolean;
}
/** (der Reihe nach, wie man sie bekommt) */
export const WAFFEN = [ADLER, KEILER, WESPE, LINKE, KEILER_BLANK, WESPEN.RECHTE, WESPEN.LINKE];
const GROB: readonly Lager[] = [ADLER, { vorrat: funde }, ...WAFFEN.slice(1)];

/** Ein Bild vom Gehilfen: die wievielte Waffe, unter welchem Schlüssel, wo es sitzt – und seine Punkte */
export type Sendung = [waffe: number, key: string, x: number, y: number, w: number, h: number, punkte: Uint8Array<ArrayBuffer>];

let gehilfe: Worker | null = null;
function schickeLos(): boolean {
  if (gehilfe) return true;
  if (typeof Worker === 'undefined') return false;
  gehilfe = new Worker(new URL('./gehilfe.ts', import.meta.url), { type: 'module' });
  gehilfe.onmessage = ({ data }: MessageEvent<Sendung>) => {
    const [waffe, key, x, y, w, h, punkte] = data;
    WAFFEN[waffe].nimm(key, { pix: new Pix(w, h, punkte), x, y });
  };
  return true;
}

/** Aufrufe je Korn; −1: es ist alles da */
const runden: Record<Korn, number> = { 1: 0, 2: 0 };
/** Zeichnet bei jedem `jeden`-ten Aufruf ein Bild auf Vorrat (im Titel zügig, im Spiel nur nebenbei) */
export function vorrat(korn: Korn, jeden = 2): void {
  if (runden[korn] < 0 || ++runden[korn] % jeden) return;
  koerne(korn);
  // (die Funde am Boden sind immer grob, und es sind nur kleine: das geht nebenbei)
  if (!(korn === 1 && schickeLos() ? funde() : GROB.some((s) => s.vorrat()))) runden[korn] = -1;
}
