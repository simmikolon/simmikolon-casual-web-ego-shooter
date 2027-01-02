// Zwischen zwei Etagen: der gläserne Aufzug außen am Turm. Ein paar Sekunden Ruhe, die Stadt sinkt weg, und aus dem Lautsprecher spricht der
// Hausherr (funk.ts). Dann geht die Tür zur nächsten Etage auf. Was sich draußen bewegt, zeichnet fahrt.ts.
import type { Himmelsname } from '../../../art/himmel';
import { T } from '../../../art/tiles/ids';
import type { ArenaDef } from '../../arena-def';
import { Bau } from '../bau';
import { innen, KABINE } from '../stile';

/** Die Kabine hinauf zu dieser Etage: `von` und `nach` in Metern, `himmel` die Stadt, gesehen aus der Höhe `bild`, `wohin` ihr Name; `steckt`: kurz davor bleibt sie hängen */
export function kabine(nr: number, von: number, nach: number, bild: number, himmel: Himmelsname, wohin: string, steckt = false): ArenaDef {
  const b = new Bau(17, 16, 4);
  b.raum({ ...KABINE, h: 2.75 }, 6, 6, 10, 9);
  b.fenster(6, 5, 10, 5);
  b.fenster(5, 6, 5, 9);
  b.fenster(11, 6, 11, 9);
  // die Tür in die Etage: zu, bis sie oben ist
  for (const x of [8, 9]) b.bild('tu_aufzugtuer', 'S', x, 9, 0, 1, { h: 2.5 });
  for (const [x, z] of [[6, 6], [10, 6], [6, 9], [10, 9]]) b.decke(T.BU_SPOT, x, z), b.schein(x + 0.5, 2.3, z + 0.5, 3.4, [0.5, 0.4, 0.26]);
  b.schein(8.5, 1.8, 9.2, 3, [0.22, 0.5, 0.6]);
  b.spiegel(6, 6, 10, 9, 0.75, { sky: true });
  const start = { x: 8.5, z: 8.3, yaw: -Math.PI / 2 };
  return b.def({
    id: 'turm-fahrt-' + nr,
    name: 'GOING UP',
    where: 'IN THE ELEVATOR',
    theme: innen([0.02, 0.024, 0.05], [0.07, 0.075, 0.11], 0.008),
    himmel,
    musicKey: 0,
    stations: [{ name: 'GOING UP', waves: 0, start, altar: { x: 8.5, z: 8 } }],
    turm: { label: wohin, raum: 'kabine', vor: 0, plaene: [{ cost: 1, rate: 1, room: 1, shape: 'steady' }], fuersten: [], gepaeck: [], fahrt: [von, nach, bild], steckt },
  });
}
