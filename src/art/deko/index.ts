// Die Kulisse aller Karten in voller Feinheit (64 Bildpunkte je Schritt). Gezeichnet wird ein Bild erst, wenn eine Karte geladen wird, in der
// es steht, und dann bleibt es liegen; in die Textur kommt immer nur die Kulisse der geladenen Karte (Renderer.setScenery).
import type { Pix } from '../../gfx/pix';
import type { TurmDef } from '../../game/turm/plan';
import type { Arena } from '../../game/arena';
import { beinhausDeko } from './beinhaus';
import { beinhausFront } from './beinhaus-front';
import { beuteDeko } from './beute';
import { bueroDeko } from './buero';
import { turmNeuDeko } from './turm-neu';
import { turmDreiDeko } from './turm-drei';
import { turmFuenfDeko } from './turm-fuenf';
import { turmVierDeko } from './turm-vier';
import { fackelDeko } from './fackel';
import { fleckenDeko } from './flecken';
import { geschossDeko } from './geschosse';
import { glutDeko } from './glut';
import { goreDeko } from './gore';
import { hoelleDeko } from './hoelle';
import { hoelleOrteDeko } from './hoelle-orte';
import { kerzenDeko } from './kerzen';
import { klammDeko } from './klamm';
import { klammStein } from './klamm-stein';
import { klammTuer } from './klamm-tuer';
import { klosterDeko } from './kloster';
import { klosterBau } from './kloster-bau';
import { klosterGlas } from './kloster-glas';
import { kryptaDeko } from './krypta';
import { kryptaFeuer } from './krypta-feuer';
import { kryptaZier } from './krypta-zier';
import { geisterDeko } from './geister';
import { gitterDeko } from './gitter';
import { rieseDeko } from './riese';
import { schussDeko } from './schuss';
import { torDeko } from './tor';
import { gruftGruen } from './gruftgruen';
import { half, type Deko } from './werkzeug';

/** Was in jeder Karte vorkommen kann: Geschosse, Feuer und Rauch, Flecken, Brocken – und Beute, auch das Lebenslicht */
const ueberall: Deko = { candle0: kerzenDeko.candle0, candle1: kerzenDeko.candle1, ...geschossDeko, ...schussDeko, ...geisterDeko, ...fleckenDeko, ...goreDeko, ...beuteDeko };
const ALL: Deko = { ...klosterDeko, ...klosterGlas, ...klosterBau, ...hoelleDeko, ...hoelleOrteDeko, ...beinhausDeko, ...beinhausFront, ...rieseDeko, ...gitterDeko, ...klammDeko, ...klammStein, ...klammTuer, ...kryptaDeko, ...kryptaFeuer, ...kryptaZier, ...gruftGruen, ...kerzenDeko, ...fackelDeko, ...glutDeko, ...beuteDeko, ...torDeko, ...bueroDeko, ...turmNeuDeko, ...turmDreiDeko, ...turmVierDeko, ...turmFuenfDeko, ...ueberall };
const done = new Map<string, Pix>();

const painted = (name: string): Pix => {
  let p = done.get(name);
  if (!p) done.set(name, (p = ALL[name]()));
  return p;
};
/** alle Bilder, deren Name so beginnt und mit einer Nummer endet – oder genau so heißt */
const family = (stem: string): string[] => Object.keys(ALL).filter((n) => n.startsWith(stem) && /^\d*r?$/.test(n.slice(stem.length)));

/** Was erst im Spiel dazukommt: herabgefallene Leuchter, laufende Walzen, gesprungene Becken */
function sonderbar(t: TurmDef | undefined): string[] {
  if (!t) return [];
  const out: string[] = [];
  for (const art of ['luester', 'glocke']) if (t.haengt.some((h) => h.art === art)) out.push('tu_' + art, `tu_${art}_liegt`);
  if (t.automaten.length) out.push('tu_walze0', 'tu_walze1', 'tu_walze2', 'tu_walze3', 'tu_walze_gold', 'tu_walze_herz', 'tu_walze_schachtel', 'tu_walze_tod', 'tu_walze_bombe', 'tu_automat_aus');
  if (t.sprengt.some((s) => s.art === 'becken')) out.push('tu_becken_riss', 'tu_becken_leer');
  if (t.sprengt.some((s) => s.art === 'kasten')) out.push('tu_kasten_aus');
  if (t.ventile.length) out.push('tu_ventil');
  if (t.schranken.length) out.push('tu_sender', 'tu_sender_aus');
  if (t.baender.length) out.push('tu_paket_a', 'tu_paket_b', 'tu_paket_c', 'tu_paket_sack');
  if (t.geschuetze.length) out.push('tu_geschuetz', 'tu_geschuetz_aus');
  if (t.gewichte.length) out.push('tu_gewicht');
  if (t.schaechte.length) out.push('tu_schacht');
  if (t.anzeigen.some((a) => a.art === 'schleife')) out.push('tu_warteschleife', 'tu_ziffern');
  if (t.rundtuer) out.push('tu_grosstuer');
  return out;
}

/** Was von der Kulisse in dieser Karte vorkommt: Bilder und ihre halb so großen Fassungen für die Ferne (`name~`) */
export function scenery(A: Arena): Record<string, Pix> {
  const stems = new Set<string>();
  for (const p of A.props) if (p.sprite) stems.add(p.sprite);
  // Laternen, Schalen und Fackeln; zu denen gehört, was an der Wand sitzt (draw/lamps.ts)
  for (const l of A.lights) if (l.sprite) stems.add(l.sprite);
  if (A.lights.some((l) => l.wall)) for (const n of ['fackel', 'fackel_wand', 'fackel_arm']) stems.add(n);
  for (const n of Object.keys(ueberall)) stems.add(n);
  // und in jeder Arena öffnet sich am Ende das Tor
  for (const n of Object.keys(torDeko)) stems.add(n);
  const d = A.def;
  if (d.ravens) stems.add('kh_rabe');
  if (d.newts) stems.add('kr_echse');
  if (d.organ) for (const n of ['bh_organist', 'bh_blatt']) stems.add(n);
  if (d.gazers) for (const n of ['bh_gaffer', 'bh_riese']) stems.add(n);
  if (d.turm) for (const n of ['tu_rolltor', 'tu_aufzugtuer', 'tu_glastuer', 'tu_leuchte', 'tu_scheibe', 'tu_scheibe_o', 'tu_scheibe_rest', 'tu_fenster', 'tu_scherben', 'tu_fass', 'tu_gas', 'tu_tank_riss', 'tu_tank_leer']) stems.add(n);
  else if (A.gates.length > 0) stems.add('gate');
  for (const n of sonderbar(d.turm)) stems.add(n);
  if (A.doors.length > 0 && !d.turm) for (const n of ['kl_tuer', 'kl_tuerrune']) stems.add(n);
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
