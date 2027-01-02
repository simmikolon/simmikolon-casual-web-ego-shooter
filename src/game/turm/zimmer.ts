// Wie Zimmer und Kampfplätze eingerichtet werden – Bausteine, die mehrere Etagen teilen.
import type { RGB } from '../../gfx/renderer';
import type { EType } from '../data/enemies';
import type { Fund, Geisel } from './plan';
import { type Bau, type Leuchtart, type Seite, type Zimmer } from './bau';
import { AKTENBOCK, AKTENSCHRANK, am, AUTOMAT, BANDMASCHINE, CALLKOJE, KARTON, KARTON2, KESSEL, KESSELBLECH, KOFFER, KOJE, KONFERENZ, KONSOLE, KUEBEL, LEITPULT, PAKETE, PAKETTURM, PUMPE, RACK, REGAL, RELAIS, SCHALTKASTEN, SCHAUBECKEN, SOFA, SORTIERREGAL, SPIND, TISCH, WAFFENSCHRANK, WINDE } from './stile';

const SCHIRM: RGB = [0.16, 0.34, 0.75],
  GRUEN: RGB = [0.12, 0.6, 0.38];

/** Monitor auf einem Tisch: dreht sich nicht weg, leuchtet ein wenig in den Raum */
export function monitor(b: Bau, x: number, z: number, art = 'a', licht = true): void {
  b.deko('tu_monitor_' + art, x, z, 0.56, { y: 0.5 });
  if (licht && art !== 'c') b.schein(x, 0.9, z, 2.1, art === 'a' ? SCHIRM : GRUEN);
}

/** Ein Arbeitsplatz: Tisch (2 × 1, oder mit `hoch` 1 × 2), Schirm, Stuhl */
export function arbeitsplatz(b: Bau, x: number, z: number, hoch = false): boolean {
  if (!b.stell(TISCH, x, z, hoch ? x : x + 1, hoch ? z + 1 : z)) return false;
  const r = am(x, z, 9);
  const mx = x + (hoch ? 0.5 : 1),
    mz = z + (hoch ? 1 : 0.5);
  monitor(b, mx, mz, r < 0.4 ? 'a' : r < 0.72 ? 'b' : 'c', r < 0.5);
  const sx = hoch ? x + (b.frei(x + 1, z) ? 1.45 : -0.45) : mx + (r - 0.5),
    sz = hoch ? mz : z + (b.frei(x, z + 1) ? 1.5 : -0.5);
  if (b.frei(Math.floor(sx), Math.floor(sz))) b.deko(r < 0.3 ? 'tu_stuhl_um' : 'tu_stuhl', sx, sz, r < 0.3 ? 1.05 : 0.66);
  return true;
}

/** Waffenkoffer in der Mitte eines Kampfplatzes: (x,z) ist die Ecke zwischen seinen vier Zellen */
export function koffer(b: Bau, x: number, z: number): { x: number; z: number } {
  b.block(KOFFER, x - 1, z - 1, x, z);
  b.glimmt(x, 1.3, z, 6, [0.12, 0.62, 0.8], 'atmet');
  return { x, z };
}

/** Kojen: je zwei Arbeitsplätze Rücken an Rücken an einer Trennwand */
export function kojen(b: Bau, x: number, z: number): void {
  for (let k = 0; k < 5; k++) b.stell(KOJE, x + k, z);
  arbeitsplatz(b, x, z - 1);
  arbeitsplatz(b, x + 3, z - 1);
  arbeitsplatz(b, x, z + 1);
  arbeitsplatz(b, x + 3, z + 1);
}

const ecken = ({ x0, z0, x1, z1 }: Zimmer): [number, number][] => [[x0, z0], [x1, z0], [x0, z1], [x1, z1]];

/** Kleine Büros: Tisch, Pflanze, Papier, hier und da ein Toter */
export function buero(b: Bau, r: Zimmer): void {
  const { rng, x0, z0, x1, z1 } = r;
  const hoch = rng() < 0.5;
  arbeitsplatz(b, hoch ? (rng() < 0.5 ? x0 : x1) : x0 + Math.floor(rng() * (x1 - x0)), hoch ? z0 + Math.floor(rng() * (z1 - z0)) : rng() < 0.5 ? z0 : z1, hoch);
  const [ex, ez] = ecken(r)[Math.floor(rng() * 4)];
  if (rng() < 0.55 && b.stell(KUEBEL, ex, ez)) b.deko(rng() < 0.5 ? 'tu_ficus' : 'tu_palme', ex + 0.5, ez + 0.5, 1.15, { y: 0.45 });
  if (rng() < 0.6) b.flach('tu_papier', x0 + 1 + rng() * (x1 - x0), z0 + 1 + rng() * (z1 - z0), 1.5, rng() * 6);
  toter(b, r, 0.3);
}

/** Lager: Regale und Kartons */
export function lager(b: Bau, r: Zimmer): void {
  const { rng, x0, z0, x1, z1 } = r;
  for (const z of [z0, z1]) for (let x = x0; x <= x1; x++) if (rng() < 0.6) b.stell(rng() < 0.6 ? REGAL : rng() < 0.5 ? KARTON2 : KARTON, x, z);
  toter(b, r, 0.25);
}

/** Pausenraum: Automat, Wasserspender, Sofa */
export function pause(b: Bau, r: Zimmer): void {
  const { rng, x0, z0, x1, z1 } = r;
  const x = x0 + 0.5 + Math.floor(rng() * (x1 - x0 + 1));
  if (!b.frei(Math.floor(x), z0 - 1)) {
    b.bild('tu_automat', 'N', x, z0, 0, 1.06, { frames: 2, rate: 1.4, z: z0 + 0.2 });
    b.schein(x, 1.1, z0 + 0.7, 3.6, [0.12, 0.5, 0.95]);
  }
  b.deko('tu_spender', x1 + 0.6, z0 + 0.45, 0.52);
  b.stell(SOFA, x0, z1, x0 + 1, z1);
  if (rng() < 0.5) b.deko('tu_warnschild', x0 + 1 + rng() * (x1 - x0), z0 + 1.6, 0.5);
  toter(b, r, 0.45);
}

/** Kopierraum: das Gerät zieht noch Papier */
export function kopierraum(b: Bau, r: Zimmer): void {
  const { rng, x0, z0, x1, z1 } = r;
  b.deko('tu_kopierer', x0 + 0.6, z0 + 0.5, 1.1);
  b.glimmt(x0 + 0.7, 1.3, z0 + 0.8, 3.2, [0.25, 0.9, 0.6], 'zuckt', rng());
  for (let k = 0; k < 2; k++) b.flach('tu_papier', x0 + 0.8 + rng() * (x1 - x0), z0 + 0.8 + rng() * (z1 - z0), 1.5, rng() * 6);
  b.stell(KARTON, x1, z1);
  toter(b, r, 0.25);
}

/** Serverkammer: ein, zwei Reihen Schränke */
export function serverkammer(b: Bau, r: Zimmer): void {
  const { rng, x0, z0, x1, z1 } = r;
  for (let z = z0; z <= z1; z += 2) for (let x = x0; x <= x1; x++) if (rng() < 0.75) b.stell(RACK, x, z);
  if (rng() < 0.5) b.haengt('tu_kabel', x0 + 1 + rng() * (x1 - x0), z0 + 1 + rng() * (z1 - z0), 0.62);
}

/** Einer, der es nicht geschafft hat: an eine Wand gelehnt oder auf dem Boden */
export function toter(b: Bau, r: Zimmer, p: number): void {
  const { rng, x0, z0, x1, z1 } = r;
  if (rng() > p) return;
  const x = x0 + 0.7 + rng() * (x1 - x0 - 0.4),
    z = z0 + 0.5 + rng() * (z1 - z0);
  const art = rng();
  if (!b.frei(Math.floor(x), Math.floor(z))) return;
  if (art < 0.3) {
    b.deko('tu_toter_liegt', x, z, 1.7);
    b.flach('tu_spur', x, z + 0.6, 2, rng() * 6);
  } else b.deko(art < 0.55 ? 'tu_toter_hut' : art < 0.8 ? 'tu_toter' : 'tu_toter_wache', x, z, 0.95);
}

/** Sitzt an dieser Wand */
export function lehnt(b: Bau, seite: Seite, x: number, z: number, art = 'tu_toter'): void {
  const X = seite === 'W' ? Math.floor(x) + 0.3 : seite === 'O' ? Math.floor(x) + 0.7 : x,
    Z = seite === 'N' ? Math.floor(z) + 0.3 : seite === 'S' ? Math.floor(z) + 0.7 : z;
  b.deko(art, X, Z, 0.95);
}

/** Je Zimmer eine Leuchte oder zwei; `mode` würfelt, ob sie flackert */
export function licht(b: Bau, r: Zimmer, l: Leuchtart, defekt = 0.2, aus = 0.1): void {
  const { rng, x0, z0, x1, z1 } = r;
  const setz = (x: number, z: number): void => {
    const w = rng();
    if (w < aus) return;
    b.leuchte(l, x, z, w < aus + defekt ? 'defekt' : undefined);
  };
  const mz = (z0 + z1) >> 1,
    mx = (x0 + x1) >> 1;
  if (x1 - x0 >= 4) setz(x0 + 1, mz), setz(x1 - 1, mz);
  else if (z1 - z0 >= 4) setz(mx, z0 + 1), setz(mx, z1 - 1);
  else setz(mx, mz);
}

/** Die freie Zelle, die der Mitte des Zimmers am nächsten liegt */
export function mitte(b: Bau, { x0, z0, x1, z1 }: Zimmer): { x: number; z: number } {
  const mx = (x0 + x1 + 1) / 2,
    mz = (z0 + z1 + 1) / 2;
  let best = { x: mx, z: mz },
    d = 1e9;
  for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) {
    const e = Math.hypot(x + 0.5 - mx, z + 0.5 - mz);
    if (e < d && b.frei(x, z)) (d = e), (best = { x: x + 0.5, z: z + 0.5 });
  }
  return best;
}

/** Wer in welchem Zimmer wartet: Nummer des Zimmers, Art, Zahl */
export const lauert = (b: Bau, zimmer: Zimmer[], ...wer: [number, EType, number][]): void => {
  for (const [i, type, n] of wer) b.lauer.push({ type, n, ...mitte(b, zimmer[i]) });
};
/** Was in welchem Zimmer liegt */
export const liegt = (b: Bau, zimmer: Zimmer[], ...was: [number, Omit<Fund, 'x' | 'z'>][]): void => {
  for (const [i, f] of was) {
    const p = mitte(b, zimmer[i]);
    b.funde.push({ ...f, ...p });
    // (ein Fund ist zu sehen, auch wo es dunkel ist)
    b.schein(p.x, 0.9, p.z, 2.4, f.kind === 'waffe' ? [0.1, 0.5, 0.65] : [0.3, 0.26, 0.14]);
  }
};

/** Ein Spielautomat (automaten.ts): false = hier passt er nicht */
export function automat(b: Bau, x: number, z: number): boolean {
  if (!b.stell(AUTOMAT, x, z)) return false;
  b.automaten.push({ x: x + 0.5, z: z + 0.5 });
  return true;
}
/** Ein Schaubecken, raumhoch: Es leuchtet, und es platzt (sprengt.ts) */
export function becken(b: Bau, x: number, z: number, k = 1): boolean {
  if (!b.stell(SCHAUBECKEN, x, z)) return false;
  b.schein(x + 0.5, 1.5, z + 0.5, 4.6, [0.1 * k, 0.5 * k, 0.72 * k]);
  b.sprengt.push({ art: 'becken', x: x + 0.5, z: z + 0.5 });
  return true;
}
/** Kerzen: ein Ständer und sein Licht (es flackert nicht, es atmet) */
export function kerzen(b: Bau, x: number, z: number, lebt = false): void {
  b.deko('tu_staender', x, z, 1.1);
  if (lebt) b.glimmt(x, 1.7, z, 6.4, [1.9, 1.04, 0.42], 'atmet', am(x, z));
  else b.schein(x, 1.7, z, 6.4, [1.15, 0.64, 0.26]);
}

/** Gespräch unter vier Augen: Einer davon ist noch da */
export function gespraech(b: Bau, r: Zimmer): void {
  const { rng, x0, z0, x1 } = r;
  const x = x0 + 1 + Math.floor(rng() * (x1 - x0 - 2));
  if (b.stell(KONFERENZ, x, z0 + 1, x + 1, z0 + 1)) b.deko('tu_papier', x + 1, z0 + 1.5, 0.9, { flat: true, y: 0.515, rot: rng() * 6 });
  b.deko('tu_bewerber', x + 1, z0 + 0.5, 0.98);
  b.deko(rng() < 0.5 ? 'tu_stuhl' : 'tu_stuhl_um', x + 0.8, z0 + 2.6, rng() < 0.5 ? 0.66 : 0.9);
}
/** Aktenkammer: Schränke an den Wänden, und einer hat den Stapel nicht mehr halten können */
export function aktenkammer(b: Bau, r: Zimmer): void {
  const { rng, x0, z0, x1, z1 } = r;
  for (const z of [z0, z1]) for (let x = x0; x <= x1; x++) if (rng() < 0.62) b.stell(rng() < 0.7 ? AKTENSCHRANK : AKTENBOCK, x, z);
  if (rng() < 0.6) b.deko('tu_aktenberg', x0 + 1 + rng() * (x1 - x0 - 1), (z0 + z1 + 1) / 2, 1.25);
  else toter(b, r, 0.5);
}
/** Pumpen und Rohre unter der Decke */
export function pumpraum(b: Bau, r: Zimmer): void {
  const { rng, x0, z0, x1, z1 } = r;
  for (const z of [z0, z1]) for (let x = x0; x <= x1; x++) if (rng() < 0.3) b.stell(PUMPE, x, z);
  if (rng() < 0.7) b.haengt('tu_rohrbuendel', (x0 + x1 + 1) / 2, (z0 + z1 + 1) / 2, 2.6);
  toter(b, r, 0.25);
}
/** Kessel, 3 × 2 Zellen, die Feuertür zeigt nach Süden; davor atmet die Glut */
export function kessel(b: Bau, x: number, z: number): void {
  b.block(KESSELBLECH, x, z, x + 2, z + 1);
  b.block(KESSEL, x + 1, z + 1);
  b.haengt('tu_rohrbuendel', x + 1.5, z + 2.1, 3.4);
  b.glimmt(x + 1.5, 0.8, z + 2.9, 8.5, [2.1, 0.92, 0.26], 'atmet', am(x, z));
  b.schein(x + 1.5, 1.7, z + 2.9, 5, [1.1, 0.66, 0.28]);
}
/** Ein Schaltkasten: Er hält drei Treffer, dann entlädt er sich (sprengt.ts) */
export function schaltkasten(b: Bau, x: number, z: number): boolean {
  if (!b.stell(SCHALTKASTEN, x, z)) return false;
  b.sprengt.push({ art: 'kasten', x: x + 0.5, z: z + 0.5 });
  b.schein(x + 0.5, 1.5, z + 0.5, 3.4, [0.16, 0.5, 0.72]);
  return true;
}
/** Rechenzimmer: Bandmaschinen, eine Konsole, Lochkarten */
export function rechenzimmer(b: Bau, r: Zimmer): void {
  const { rng, x0, z0, x1, z1 } = r;
  const z = rng() < 0.5 ? z0 : z1;
  for (let x = x0; x <= x1; x++) if (rng() < 0.55) b.stell(BANDMASCHINE, x, z);
  if (rng() < 0.6) b.stell(KONSOLE, x0 + 1, z === z0 ? z1 : z0, x0 + 2, z === z0 ? z1 : z0);
  b.flach('tu_lochkarten', x0 + 1 + rng() * (x1 - x0), (z0 + z1 + 1) / 2, 1.6, rng() * 6);
  toter(b, r, 0.3);
}

/** Poststube: Fächer und Pakete an den Wänden, Briefe überall */
export function poststube(b: Bau, r: Zimmer): void {
  const { rng, x0, z0, x1, z1 } = r;
  for (const z of [z0, z1]) for (let x = x0; x <= x1; x++) if (rng() < 0.5) b.stell(rng() < 0.5 ? SORTIERREGAL : rng() < 0.5 ? PAKETE : PAKETTURM, x, z);
  b.flach('tu_briefe', x0 + 1 + rng() * (x1 - x0), (z0 + z1 + 1) / 2, 1.7, rng() * 6);
  const art = rng(),
    x = x0 + 1 + rng() * (x1 - x0 - 1);
  if (art < 0.4) b.deko('tu_postsack', x, (z0 + z1 + 1) / 2, 0.95);
  else if (art < 0.65) b.deko('tu_postwagen', x, (z0 + z1 + 1) / 2, 1.35);
  else toter(b, r, 0.5);
}
/** Ein Platz im Callcenter: Tisch, Telefon, und wer noch in der Leitung ist */
export function telefonplatz(b: Bau, x: number, z: number, s: 1 | -1): void {
  if (!b.stell(TISCH, x, z, x + 1, z)) return;
  const w = am(x, z, 7);
  monitor(b, x + 0.6, z + 0.5, w < 0.5 ? 'a' : 'b', w < 0.45);
  b.deko('tu_telefon', x + 1.45, z + 0.5, 0.5, { y: 0.5, frames: 2, rate: 1.2 + w * 2.4 });
  const n = z + 0.5 + s * 1.05;
  if (!b.frei(x, Math.floor(n))) return;
  if (w < 0.34) b.deko('tu_anruf', x + 1, n, 1);
  else if (w < 0.56) b.deko('tu_aufgelegt', x + 1, n, 1);
  else b.deko(w < 0.7 ? 'tu_stuhl_um' : 'tu_stuhl', x + 1, n, w < 0.7 ? 0.95 : 0.66);
}
/** Callkojen: vier Plätze an einer Trennwand aus Stoff, 5 × 3 */
export function callkojen(b: Bau, x: number, z: number): void {
  for (let k = 0; k < 5; k++) b.stell(CALLKOJE, x + k, z);
  for (const s of [-1, 1] as const) telefonplatz(b, x, z + s, s), telefonplatz(b, x + 3, z + s, s);
}
/** Kleines Callzimmer: eine Reihe Plätze an der Wand */
export function callzimmer(b: Bau, r: Zimmer): void {
  const { rng, x0, z0, x1, z1 } = r;
  const s = rng() < 0.5 ? 1 : -1;
  for (let x = x0; x < x1; x += 3) if (rng() < 0.8) telefonplatz(b, x, s > 0 ? z0 : z1, s);
  toter(b, r, 0.3);
}
/** Wachstube: Spinde, ein Waffenschrank, ein Pult */
export function wachstube(b: Bau, r: Zimmer): void {
  const { rng, x0, z0, x1, z1 } = r;
  for (let x = x0; x <= x1; x++) if (rng() < 0.42) b.stell(rng() < 0.6 ? SPIND : WAFFENSCHRANK, x, rng() < 0.5 ? z0 : z1);
  if (rng() < 0.4) b.stell(LEITPULT, x0 + 1, z0, x0 + 2, z0);
  if (rng() < 0.3) b.deko('tu_munkiste', x1 + 0.3, z1 + 0.4, 0.9);
  toter(b, r, 0.35);
}
/** Verhörzimmer: ein Tisch, eine Lampe, und die Antwort */
export function verhoer(b: Bau, r: Zimmer): void {
  const { x0, z0, x1 } = r;
  const x = (x0 + x1 + 1) / 2;
  b.deko('tu_verhoert', x, z0 + 0.7, 0.98);
  b.flach('tu_spur', x + 0.3, z0 + 1.5, 2, 1.2);
  b.deko('tu_stuhl_um', x - 1.2, z0 + 2.3, 0.95);
}
/** Triebwerkskammer: Motoren und Relais */
export function triebwerk(b: Bau, r: Zimmer): void {
  const { rng, x0, z0, x1, z1 } = r;
  for (const z of [z0, z1]) for (let x = x0; x <= x1; x++) if (rng() < 0.3) b.stell(rng() < 0.55 ? WINDE : RELAIS, x, z);
  if (rng() < 0.3) b.deko('tu_monteur', x0 + 1 + rng() * (x1 - x0), (z0 + z1 + 1) / 2, 1.15);
  else toter(b, r, 0.25);
}
/** Hier kniet jemand und lebt noch: mitten im Zimmer, unter einer Lampe, und um ihn steht, was ihn haben will */
export function geisel(b: Bau, r: Zimmer, lohn: Geisel['lohn'], wer: Geisel['wer'], type: EType, n: number): void {
  const { x, z } = mitte(b, r);
  b.geisel(x, z, lohn, wer, type, n);
  b.flach('tu_spur', x + 0.5, z + 0.3, 1.8, 0.7);
  b.schein(x, 1.9, z, 3.6, [0.4, 0.62, 0.42]);
}
/** Der Wachraum: ein Pult an der Wand, Schirme darüber, und der vom Dienst */
export function wachraum(b: Bau, r: Zimmer): void {
  const { x0, z0, x1, z1 } = r;
  const x = Math.floor((x0 + x1) / 2);
  // (an der Wand, in der kein Durchgang ist)
  for (const [z, s, seite] of [[z0, 1, 'N'], [z1, -1, 'S']] as const) {
    if (!b.stell(LEITPULT, x, z, x + 1, z)) continue;
    b.pult(x + 1, z + 0.5 + s * 1.4);
    b.bild('tu_wachraum', seite, x + 1, z, 1.55, 1.9);
    b.schein(x + 1, 1.4, z + 0.5 + s, 4, [0.14, 0.6, 0.68]);
    b.deko('tu_wachmann', x - 0.45, z + 0.5 + s * 0.3, 0.95);
    return;
  }
  throw new Error('Etage: im Wachraum ist kein Platz für das Pult');
}
/** Hier sieht eine Kamera zu: Ihr Fleck wandert durch die Mitte des Zimmers */
export function bewacht(b: Bau, r: Zimmer): void {
  b.kamera((r.x0 + r.x1 + 1) / 2, r.z0 + 0.3, Math.PI / 2, (r.z1 - r.z0 + 1) / 2 - 0.1);
}
