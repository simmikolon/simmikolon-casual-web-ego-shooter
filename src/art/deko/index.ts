// Die Kulisse aller Karten in voller Feinheit (64 Bildpunkte je Schritt). Gezeichnet wird ein Bild erst, wenn eine Karte geladen wird, in der
// es steht, und dann bleibt es liegen; in die Textur kommt immer nur die Kulisse der geladenen Karte (Renderer.setScenery).
import type { Pix } from '../../gfx/pix';
import type { Arena } from '../../game/arena';
import { beinhausDeko } from './beinhaus';
import { feuerDeko } from './feuer';
import { frostDeko } from './frost';
import { glutDeko } from './glut';
import { hoelleDeko } from './hoelle';
import { hoelleOrteDeko } from './hoelle-orte';
import { kerzenDeko } from './kerzen';
import { klammDeko } from './klamm';
import { klosterDeko } from './kloster';
import { kryptaDeko } from './krypta';
import { turmDeko } from './turm';
import { half, type Deko } from './werkzeug';

const ALL: Deko = { ...klosterDeko, ...hoelleDeko, ...hoelleOrteDeko, ...beinhausDeko, ...klammDeko, ...kryptaDeko, ...frostDeko, ...turmDeko, ...kerzenDeko, ...feuerDeko, ...glutDeko };
const done = new Map<string, Pix>();

const painted = (name: string): Pix => {
  let p = done.get(name);
  if (!p) done.set(name, (p = ALL[name]()));
  return p;
};
/** alle Bilder, deren Name so beginnt und mit einer Nummer endet – oder genau so heißt */
const family = (stem: string): string[] => Object.keys(ALL).filter((n) => n.startsWith(stem) && /^\d*r?$/.test(n.slice(stem.length)));

/** Was von der Kulisse in dieser Karte vorkommt: Bilder und ihre halb so großen Fassungen für die Ferne (`name~`) */
export function scenery(A: Arena): Record<string, Pix> {
  const stems = new Set<string>();
  for (const p of A.props) {
    if (p.sprite) stems.add(p.sprite);
    if (p.back) stems.add(p.back);
  }
  // Laternen und Schalen; die Fackeln an der Wand nur in Karten, die auch sonst fein sind (draw/lamps.ts)
  for (const l of A.lights) if (l.sprite) stems.add(l.sprite.startsWith('torch_') ? (A.def.fein ? 'f' + l.sprite : '') : l.sprite);
  stems.delete('');
  // das Lebenslicht kann überall liegen
  stems.add('candle');
  const d = A.def;
  if (d.ravens) stems.add('kh_rabe');
  if (d.newts) stems.add('kr_echse');
  if (d.organ) stems.add('bh_organist');
  if (d.gazers) stems.add('bh_gaffer');
  if (d.critters) stems.add('ping');
  if (A.hasLava) for (const n of Object.keys(glutDeko)) stems.add(n);
  const out: Record<string, Pix> = {};
  for (const s of stems) for (const n of family(s)) {
    out[n] = painted(n);
    out[n + '~'] = half(out[n]);
  }
  return out;
}

/** Alles auf einmal, für die Grafikschau (?debug=art) */
export function allScenery(): Record<string, Pix> {
  return Object.fromEntries(Object.keys(ALL).map((n) => [n, painted(n)]));
}
