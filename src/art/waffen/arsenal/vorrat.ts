// Der Vorrat des Arsenals: Jede Haltung (arsenal.ts) wird einmal gezeichnet und dann aufgehoben. Wie beim Relikt (relikt-vorrat.ts) zeichnet ein
// Gehilfe (ein Worker) auf einem anderen Kern, und zwar gleich alles, was eine Waffe braucht, sobald der Spieler sie hat oder sie am Altar
// schwebt. Fehlt doch einmal ein Bild, bleibt das vorige stehen; nur die Ruhehaltung zeichnet das Spiel zur Not selbst.
import { Pix } from '../../../gfx/pix';
import type { Bild } from '../bank';
import { type Ansicht, type Bauart, haltungen, nameVon, zeichne, type Zeichnung, zeigtPatrone } from './arsenal';
import type { Patrone } from './munition';

export type Lieferung = [name: string, was: Zeichnung];

const fertig = new Map<string, Zeichnung>();
const bestellt = new Set<string>();
let gehilfe: Worker | null = null;

function schickeLos(): Worker | null {
  if (gehilfe || typeof Worker === 'undefined') return gehilfe;
  gehilfe = new Worker(new URL('./gehilfe.ts', import.meta.url), { type: 'module' });
  // (was herüberkommt, hat seine Klasse verloren: Pix entsteht hier neu)
  const neu = (b: Bild): Bild => ({ ...b, pix: new Pix(b.pix.w, b.pix.h, b.pix.d) });
  gehilfe.onmessage = ({ data: [name, z] }: MessageEvent<Lieferung>) => fertig.set(name, { ...z, bild: neu(z.bild), spur: z.spur && neu(z.spur) });
  return gehilfe;
}

/** Diese Ansicht, sobald es sie gibt. `gleich`: nicht warten, sondern selbst zeichnen */
export function ansicht(a: Ansicht, gleich = false): Zeichnung | null {
  const name = nameVon(a);
  const da = fertig.get(name);
  if (da) return da;
  const w = gleich ? null : schickeLos();
  if (!w) {
    const z = zeichne(a);
    fertig.set(name, z);
    return z;
  }
  if (!bestellt.has(name)) {
    bestellt.add(name);
    w.postMessage(a);
  }
  return null;
}

const ganz = new Set<string>();
/** Alles, was diese Waffe je zeigt, wird schon gezeichnet (`patrone`: auch, wie er diese Patronen lädt) */
export function bereite(art: Bauart, zwei: boolean, patrone?: Patrone): void {
  if (patrone && !ganz.has(art + patrone)) {
    ganz.add(art + patrone);
    for (const haltung of haltungen(art, zwei)) if (zeigtPatrone(haltung)) ansicht({ art, haltung, seite: 1, zwei, patrone });
  }
  const k = art + zwei;
  if (ganz.has(k)) return;
  ganz.add(k);
  for (const haltung of haltungen(art, zwei)) for (const seite of zwei ? ([1, -1] as const) : ([1] as const)) ansicht({ art, haltung, seite, zwei });
}
