// Das Relikt: die eigene Waffe des Spielers, aus der Gruft gehoben. Schwarzes Eisen, Messing, Knochen – und in der Mitte eine Kammer aus
// Glas, in der etwas leuchtet. Sie wächst mit ihm: Jede Stufe ist dieselbe Waffe, nur weiter aufgegangen. Ein Kern gibt ihr einen anderen
// Kopf und ihrem Licht seine Farbe, ein passender Segen vollendet sie, und mit dem Segen des Zwillings liegt in jeder Hand eine.
//
// Was man an ihr abliest:
//   - die Rosette hinten: so viele Blätter leuchten, wie der Weg zur nächsten Stufe weit ist
//   - die Mündungen: so viele, wie sie Stufen hat (relikt-koepfe.ts)
//   - die Rippen über der Kammer: Sie öffnen sich mit jeder Stufe weiter
//   - das Glas: Auf der vierten Stufe ist es gesprungen, und davor erwacht ein Tier (relikt-erweckt.ts)
//   - das Magazin außen: so viele Ampullen leuchten, wie Schüsse darin sind
//
// Sie wird in drei Lagen gezeichnet, die sich im Spiel gegeneinander bewegen – hinten das Magazin, dann der Kopf (relikt-koepfe.ts), vorn der
// Leib mit den Händen –, und was daran leuchtet, noch einmal als kleine Bilder für sich (Lagen): Das Spiel legt nur die richtigen darüber
// und zeichnet nie dieselbe Waffe für jeden Schuss neu. Die Bausteine stehen in relikt-teile.ts, der Vorrat in relikt-vorrat.ts.
import { type Col, EMI, Pix } from '../../gfx/pix';
import { rot, type V3 } from '../puppe';
import { at, Bank, bild as imBild, type Bild, mitKorn, type Ort, zielen } from './bank';
import { EISEN, MESSING } from './faust';
import { TIERE, tierBilder, tierKopf, tierSchaedel } from './relikt-erweckt';
import { GURT, gurtkasten, gurtweg, patrone } from './relikt-gurt';
import { bilder, type Kern, setze } from './relikt-koepfe';
import { amGriff, AMPULLE, anStange, BLATT, DUNKEL, GLAS, glas, KNOCHEN, leitung, LICHT, type Licht, magazin, type P2, rippe, rueckplatte } from './relikt-teile';

/** Die vierte erreicht sie nur mit einem Kern, in dem ein Tier steckt (relikt-erweckt.ts) */
export type Stufe = 1 | 2 | 3 | 4;
/** So weit kann sie mit diesem Kern wachsen */
export const hoechste = (kern: Kern): Stufe => (TIERE[kern] ? 4 : 3);
/** Eine Waffe, wie sie gerade aussieht. `seite` 0: eine für beide Hände, sonst die in der rechten (1) oder linken (−1) Hand. */
export interface Gestalt {
  stufe: Stufe;
  kern: Kern;
  seite: 0 | 1 | -1;
  meister: boolean;
}
export const schluessel = (g: Gestalt): string => `${g.kern}${g.stufe}${g.seite ? (g.seite < 0 ? 'l' : 'r') : ''}${g.meister ? 'm' : ''}`;

/** So viele Schuss passen ins Magazin, von Stufe zu Stufe – und in eine von zweien. Wer Kugeln verschießt, hat mehr davon. */
const MAGAZIN: Record<Kern, { stufen: readonly number[]; zwei: number }> = {
  leer: { stufen: [12, 16, 18], zwei: 14 },
  arc: { stufen: [8, 10, 12, 12], zwei: 8 },
  blast: { stufen: [4, 5, 6, 6], zwei: 4 },
  plasma: { stufen: [24, 28, 34, 34], zwei: 28 },
  saw: { stufen: [5, 6, 7, 7], zwei: 5 },
  burn: { stufen: [6, 8, 10, 10], zwei: 6 },
  lead: { stufen: [45, 70, 110, 130], zwei: 60 },
};
export const fasst = (kern: Kern, stufe: Stufe, zwei: boolean): number => (zwei ? MAGAZIN[kern].zwei : MAGAZIN[kern].stufen[stufe - 1]);
/** So viele davon stecken in einer Ampulle (mehr passen nicht ins Bild) */
export const JE: Record<Kern, number> = { leer: 2, arc: 1, blast: 1, plasma: 2, saw: 1, burn: 1, lead: 1 };
/** So viele Ampullen sieht man – oder Patronen im Gurt */
export const ampullen = (g: Gestalt): number => (g.kern === 'lead' ? GURT : Math.ceil(fasst(g.kern, g.stufe, g.seite !== 0) / JE[g.kern]));

interface Leib {
  /** halbe Breite des Kastens, seine Länge */
  w: number;
  l: number;
  /** Kammer: Halbmesser, Höhe ihrer Achse */
  r: number;
  h: number;
  rippen: number[];
  /** Mitte und Halbmesser der Rippen (quer, hoch), so weit schließen sie sich (Grad), Dicke, Schwung nach vorn */
  rc?: P2;
  rr: P2;
  zu: number;
  /** ab hier (Grad) */
  ab0?: number;
  dick: number;
  schub: number;
  /** Rückplatte: halbe Breite, unten, oben; Höhe der Fialen */
  platte: [number, number, number];
  fialen: number;
  /** Magazin: wo es sitzt, und wie breit alle Ampullen zusammen sind */
  mz: number;
  am: number;
  /** so groß wird der Kopf */
  kopf: number;
  /** das Glas der Kammer ist gesprungen */
  riss?: boolean;
}
/** Die Stufen: kurz und verschlossen – länger, die Rippen gehen auf – offen wie ein Brustkorb – und noch einmal so, nur die Kammer etwas
 * kürzer: Davor braucht der Schädel Platz. Breiter wird sie nicht mehr, sonst sähe man die Gegner nicht. */
const LEIB: Record<Stufe, Leib> = {
  1: { w: 2.1, l: 9.4, r: 1.1, h: 1.35, rippen: [2.8, 5.1, 7.4], rr: [1.75, 1.7], zu: 74, dick: 0.6, schub: 0.3, platte: [2.45, -3, 1.9], fialen: 0, mz: 4.6, am: 3.7, kopf: 0.86 },
  2: { w: 2.5, l: 12, r: 1.35, h: 1.5, rippen: [2.8, 5.3, 7.8, 10.3], rr: [2.4, 2.4], zu: 60, dick: 0.7, schub: 0.5, platte: [2.8, -3.2, 2.1], fialen: 1.7, mz: 5, am: 5, kopf: 1 },
  3: { w: 2.9, l: 14, r: 1.6, h: 1.7, rippen: [2.8, 5.4, 8, 10.6], rc: [2.5, 3.6], rr: [2.9, 2.9], ab0: -92, zu: 12, dick: 0.85, schub: 0.8, platte: [3.1, -3.4, 2.2], fialen: 2.8, mz: 5.4, am: 6.2, kopf: 1.1 },
  4: { w: 2.9, l: 11.6, r: 1.6, h: 1.7, rippen: [2.6, 4.9, 7.2, 9.5], rc: [2.5, 3.6], rr: [2.9, 2.9], ab0: -92, zu: 12, dick: 0.85, schub: 0.8, platte: [3.1, -3.4, 2.2], fialen: 2.8, mz: 5.4, am: 6.2, kopf: 1.1, riss: true },
};
/** ... und eine von zweien: schmaler, aber sie wächst genauso */
const ZWILLING: Record<Stufe, Leib> = {
  1: { w: 2, l: 9.4, r: 1.05, h: 1.35, rippen: [2.8, 5.1, 7.4], rr: [1.7, 1.7], zu: 74, dick: 0.6, schub: 0.3, platte: [2.4, -3, 1.9], fialen: 0, mz: 4.6, am: 4.4, kopf: 0.78 },
  2: { w: 2.3, l: 11, r: 1.2, h: 1.4, rippen: [2.8, 5.2, 7.6, 10], rr: [2.1, 2.1], zu: 62, dick: 0.7, schub: 0.5, platte: [2.6, -3.1, 2], fialen: 1.4, mz: 4.8, am: 5, kopf: 0.84 },
  3: { w: 2.5, l: 12, r: 1.4, h: 1.6, rippen: [2.8, 5.4, 8, 10.6], rc: [2.1, 3.2], rr: [2.5, 2.5], ab0: -92, zu: 12, dick: 0.8, schub: 0.7, platte: [2.8, -3.3, 2.1], fialen: 2.4, mz: 5, am: 5, kopf: 0.88 },
  4: { w: 2.5, l: 10.6, r: 1.4, h: 1.6, rippen: [2.5, 4.7, 6.9, 9.1], rc: [2.1, 3.2], rr: [2.5, 2.5], ab0: -92, zu: 12, dick: 0.8, schub: 0.7, platte: [2.8, -3.3, 2.1], fialen: 2.4, mz: 5, am: 5, kopf: 0.88, riss: true },
};
/** Wo sie liegt: in der Mitte, die Mündung etwas angehoben. Zwei zeigen aus den Ecken aufs Fadenkreuz */
const PLATZ: Record<Stufe, [V3, number]> = { 1: [[0, -12, 42], 13], 2: [[0, -13.3, 41], 12.5], 3: [[0, -14.6, 41], 10.6], 4: [[0, -14.6, 41], 8.8] };
const ZWEI: V3 = [13, -12.5, 40];

const mittig = (P: V3, neigung: number): Ort => {
  const r = zielen(P, [0, 0, 0], 0);
  return { m: rot(r[0], r[1] - neigung, 0), o: P };
};
/** Drehung, bei der die Laufachse die Blickrichtung in dieser Entfernung kreuzt: im Bild läuft sie genau durchs Fadenkreuz */
const nach = (p: V3, weit: number): V3 => {
  const d = weit - p[2];
  return [(Math.atan2(-p[0], d) * 180) / Math.PI, (Math.atan2(p[1], Math.hypot(p[0], d)) * 180) / Math.PI, 0];
};
function ort({ seite, stufe }: Gestalt): Ort {
  if (!seite) return mittig(...PLATZ[stufe]);
  const P: V3 = [seite * ZWEI[0], ZWEI[1], ZWEI[2]];
  return { m: rot(...nach(P, 170)), o: P };
}
const inBild = (q: Ort, p: V3): P2 => imBild(at(q, p));

function leib(b: Bank, q: Ort, c: Licht, d: Leib, seite: 1 | -1, meister: boolean): void {
  const { w, l } = d;
  const kasten = b.teil(q, EISEN, { group: 20 });
  const um = (u: number, k = 1): P2[] => [[-w * 0.7 * k, 0.9], [w * 0.7 * k, 0.9], [w * k, 0.1], [w * k, u], [w * 0.76 * k, u - 0.5], [-w * 0.76 * k, u - 0.5], [-w * k, u], [-w * k, 0.1]];
  b.strang(kasten, [{ z: 0, q: um(-2.2) }, { z: l, q: um(-1.7, 0.94) }]);
  b.strich(kasten, [-w * 0.7, 0.9, 0.4], [-w * 0.66, 0.9, l], 1);
  if (meister) {
    strahlen(b, q, c, d);
    fassung(b, q, d);
  }
  rueckplatte(b, q, c, ...d.platte, d.fialen);
  const kammer = b.teil(q, EISEN, { group: 30, tex: glas(d.r, d.h, d.riss) });
  b.rohr(kammer, [0, d.h, 1.0], [0, d.h, l - 0.9], d.r, d.r, 14);
  // (Fassungen der Kammer)
  const fass = b.teil(q, MESSING, { group: 31 });
  b.rohr(fass, [0, d.h, l - 1.1], [0, d.h, l - 0.1], d.r * 1.14, d.r * 1.14, 14);
  const kn = b.teil(q, KNOCHEN, { group: 32 });
  for (const z of d.rippen) for (const s of [-1, 1] as const) rippe(b, kn, z, 1, d.rc ?? [0, 0.4], d.rr, d.ab0 ?? -5, d.zu, d.dick, s, d.schub);
  // Leitung auf der anderen Seite, vom Fuß der Platte in den Kragen
  const s = -seite;
  leitung(b, b.teil(q, MESSING, { group: 56 }), [[s * w, -1.0, 0.4], [s * (w + 0.45), -0.9, 2.4], [s * (w + 0.45), -0.7, l - 2], [s * w * 0.9, 0, l + 0.4]], 0.32);
}

/** Vollendet: hinter der Rückplatte steht ein Kranz aus Strahlen, wie um eine Monstranz */
function strahlen(b: Bank, q: Ort, c: Licht, d: Leib): void {
  const m = b.teil(q, MESSING, { group: 26 }),
    // (gedämpft: Zwischen den Rippen sähe man sonst nur grelle Dreiecke)
    hell = b.teil(q, EISEN, { group: 27, tex: () => c[1] });
  const [w, u, o] = d.platte;
  const y = u + (o - u) * 0.56;
  for (let i = 0; i < 9; i++) {
    const a = ((i - 4) / 8) * 3.5,
      lang = i % 2 ? 1.95 : 1.62;
    const p = (r: number, v: number, z: number): V3 => [Math.sin(a + v) * r * w * 1.02, y + Math.cos(a + v) * r * w, z];
    b.koerper(i % 2 ? m : hell, [p(1, -0.16, 0.4), p(1, 0.16, 0.4), p(1, 0.16, 0.8), p(1, -0.16, 0.8)], [0, 0, 0, 0].map(() => p(lang, 0, 0.6)));
  }
}

/** ... und das Glas liegt in Messing: Reife halten es, und von jedem greifen Krallen nach vorn */
function fassung(b: Bank, q: Ort, { l, r, h }: Leib): void {
  const m = b.teil(q, MESSING, { group: 33, kalt: true });
  const vorn = l - 1.1,
    n = 2;
  for (let i = 0; i < n; i++) {
    const z = 2.6 + ((vorn - 2.6) * i) / n;
    b.rohr(m, [0, h, z], [0, h, z + 0.55], r * 1.1, r * 1.1, 16);
    for (const w of [-62, 0, 62]) {
      const p = (a: number, z: number, d: number): V3 => {
        const u = ((w + a) * Math.PI) / 180;
        return [Math.sin(u) * r * d, h + Math.cos(u) * r * d, z];
      };
      b.koerper(m, [p(-13, z + 0.5, 1.02), p(13, z + 0.5, 1.02), p(13, z + 0.5, 1.12), p(-13, z + 0.5, 1.12)], [0, 0, 0, 0].map(() => p(0, z + (w ? 1.7 : 2.3), 1.05)));
    }
  }
}

// ---------------------------------------------------------------- Lagen

/** Alles, was das Spiel von einer Waffe braucht; jedes Bild liegt ab der Bildmitte, wo es hingehört */
export interface Lagen {
  leib: Bild;
  /** ... und ohne die linke Hand, wenn er sonst beide braucht */
  frei?: Bild;
  /** seine Bilder (relikt-koepfe.ts) */
  kopf: Bild[];
  magazin: Bild;
  /** was leuchtet: acht Blätter (auf dem Leib), die Ampullen (auf dem Magazin) – und die Kammer noch einmal, eine Stufe heller */
  blatt: Bild[];
  ampulle: Bild[];
  glut: Bild;
  /** Blei: So weit ist es von jeder Patrone zur nächsten, die vor ihr in die Waffe läuft */
  gurt?: P2[];
  /** die Mündungen im Bild, und die Mitte der Kammer */
  muendungen: P2[];
  kammer: P2;
}

/** Holt aus einem Bild, was mit dieser Marke gezeichnet ist: je Nummer ein eigenes, in den Farben des Lichts. Zurück bleibt `dunkel`. */
function loese({ pix, x, y }: Bild, sorte: number, n: number, hell: readonly Col[], dunkel: (ton: number) => Col): Bild[] {
  const punkte: [number, number, number][][] = Array.from({ length: n }, () => []);
  for (let v = 0; v < pix.h; v++) for (let u = 0; u < pix.w; u++) {
    const i = (v * pix.w + u) * 4;
    if (pix.d[i + 3] !== 128 || pix.d[i] !== sorte) continue;
    const ton = pix.d[i + 2];
    punkte[pix.d[i + 1]]?.push([u, v, ton]);
    pix.set(u, v, dunkel(ton));
  }
  return punkte.map((l) => {
    if (!l.length) return { pix: new Pix(1, 1), x, y };
    const x0 = Math.min(...l.map((p) => p[0])),
      y0 = Math.min(...l.map((p) => p[1]));
    const p = new Pix(Math.max(...l.map((p) => p[0])) - x0 + 1, Math.max(...l.map((p) => p[1])) - y0 + 1);
    for (const [u, v, ton] of l) p.set(u - x0, v - y0, hell[ton]);
    return { pix: p, x: x + x0, y: y + y0 };
  });
}

/** Zeichnet sie, immer im feinen Korn (Knochenarbeit: rund eine Viertelsekunde, siehe relikt-vorrat.ts) */
export const zeichne = (g: Gestalt): Lagen => mitKorn(1, () => zerlegt(g));

/** Das Magazin und was darin steckt: Ampullen – oder beim Blei der Kasten mit dem Gurt */
function magazinLagen(g: Gestalt, d: Leib, q: Ort, bank: () => Bank): Pick<Lagen, 'magazin' | 'ampulle' | 'gurt'> {
  const c = LICHT[g.kern],
    seite = g.seite || 1,
    n = ampullen(g),
    m = bank();
  if (g.kern !== 'lead') {
    magazin(m, q, seite, d.w - 0.1, d.mz, n, d.am / n);
    const kasten = m.zeichne();
    return { ampulle: loese(kasten, AMPULLE, n, c, () => DUNKEL[AMPULLE]), magazin: kasten };
  }
  // (ab der dritten Stufe stehen die Rippen weit ab: Der Kasten rückt nach außen)
  const gross = d.kopf * (g.seite ? 0.95 : 1),
    neben = d.w + (g.stufe > 2 ? 3 : 1.8);
  gurtkasten(m, q, c, seite, neben, d.mz - 2.4, gross, g.stufe);
  // (Patronen gehen nicht aus, sie laufen durch: jede ist ein eigenes Bild)
  const weg = Array.from({ length: n + 1 }, (_, i): P2 => {
    const [x, y] = gurtweg(d.w - 0.3, neben + 2.2 * gross, i - 1);
    return [seite * x, y];
  });
  return {
    magazin: m.zeichne(),
    ampulle: weg.slice(1).map((p) => {
      const b = bank();
      patrone(b, q, c, p, d.mz - 1.6);
      return b.zeichne();
    }),
    gurt: weg.slice(1).map((p, i): P2 => {
      const [a, e] = [inBild(q, [...weg[i], d.mz]), inBild(q, [...p, d.mz])];
      return [a[0] - e[0], a[1] - e[1]];
    }),
  };
}

function zerlegt(g: Gestalt): Lagen {
  const c = LICHT[g.kern];
  const d = (g.seite ? ZWILLING : LEIB)[g.stufe];
  const q = ort(g);
  const seite = g.seite || 1;
  // (die Kammer beleuchtet, was um sie herum ist)
  const bank = (): Bank => {
    const b = new Bank(seite);
    b.schein = { at: [q.o[0], q.o[1] + d.h + 2.6, q.o[2] + d.l * 0.55], r: 3 + d.r, farbe: c[2] };
    return b;
  };
  const beide = !g.seite && g.stufe > 1,
    wach = g.stufe > 3;
  const vorn = (leer: boolean): Bild => {
    const b = bank();
    leib(b, q, c, d, seite, g.meister);
    amGriff(b, q, seite);
    if (beide) anStange(b, q, [0, 12.4, 14.6, 13.4][g.stufe - 1], d.w, leer);
    if (wach) tierSchaedel(b, q, g.kern, c, d.l, d.kopf, g.meister);
    return b.zeichne();
  };
  const ganz = vorn(false);
  // (beim Schub lässt die linke Hand los)
  const frei = beide ? vorn(true) : undefined;
  if (frei) loese(frei, BLATT, 8, c, () => DUNKEL[BLATT]), loese(frei, GLAS, 1, c, (ton) => c[ton]);
  const heller: Licht = [c[1], c[2], c[3], (0xffffff | EMI) as Col];

  let vor: V3[] = [];
  const kopf = Array.from({ length: wach ? tierBilder(g.kern) : bilder(g.kern, g.stufe) }, (_, bild) => {
    const b = bank();
    const m = (wach ? tierKopf : setze)(b, q, g.kern, { c, z0: d.l - 0.4, k: d.kopf, stufe: g.stufe, meister: g.meister, bild });
    if (!bild) vor = m;
    return b.zeichne();
  });
  return {
    blatt: loese(ganz, BLATT, 8, c, () => DUNKEL[BLATT]),
    glut: loese(ganz, GLAS, 1, heller, (ton) => c[ton])[0],
    leib: ganz,
    frei,
    kopf,
    ...magazinLagen(g, d, q, bank),
    muendungen: vor.map((p) => inBild(q, p)),
    kammer: inBild(q, [0, d.h, d.l * 0.5]),
  };
}
