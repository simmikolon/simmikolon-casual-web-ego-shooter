// Fleisch: der Körper von Händen und Armen. Knochen für Knochen eine Kapsel, dazwischen gehen sie weich ineinander über
// wie Haut und Muskeln – nicht wie aneinandergesteckte Röhren. Gerechnet wird mit Abständen: für jede Stelle im Raum ist
// bekannt, wie weit es bis zur Haut ist. Daraus kommen Umriss, Rundung und auch die dunklen Stellen, wo sich zwei Finger
// oder Hand und Waffe berühren.
//
// Eine Kette ist, was miteinander verschmilzt: Kette 0 = Mittelhand und Arm, dann jeder Finger für sich. Finger wachsen
// weich aus der Hand, untereinander bleiben sie getrennt.
import { along, dot, sub, type M3, type Tex, type V3 } from '../puppe';
import type { Stoff } from './bank';

export interface Knochen {
  stoff: Stoff;
  tex?: Tex;
  /** Achsen: y läuft den Knochen entlang, z zeigt zum Handrücken */
  m: M3;
  a: V3;
  kette: number;
  laenge: number;
}

/** Zahlen je Knochen: a, b − a, 1 / Länge², Radius, Zunahme des Radius, wie weich er in seine Vorgänger übergeht */
const Z = 10;

/** Die Knochen, die für einen Teil des Bilds zählen, dicht hintereinander */
class Auswahl {
  readonly z = new Float64Array(64 * Z);
  /** Nummer jedes Knochens */
  readonly nr = new Int16Array(64);
  /** je Kette: erster Knochen, Ende (in Zahlen), welche Kette es ist */
  readonly von = new Int16Array(16);
  readonly bis = new Int16Array(16);
  readonly kette = new Int16Array(16);
  ketten = 0;
}

export class Fleisch {
  readonly knochen: Knochen[] = [];
  private z = new Float64Array(64 * Z);
  private von: number[] = [];
  private bis: number[] = [];
  private weich: number[] = [];
  /** Hülle je Kette: Mitte und Radius einer Kugel */
  private huelle = new Float64Array(16 * 4);
  private wahl = new Auswahl();

  /** Neue Kette; `weich` = so weit (cm) verschmilzt sie mit Kette 0 (0 = gar nicht) */
  kette(weich = 0): number {
    this.von.push(this.knochen.length);
    this.bis.push(this.knochen.length);
    this.weich.push(weich);
    return this.von.length - 1;
  }

  /** Knochen der zuletzt begonnenen Kette, von a nach b */
  glied(a: V3, b: V3, r0: number, r1: number, weich: number, ruecken: V3, stoff: Stoff, tex?: Tex): void {
    const d = sub(b, a);
    const l2 = Math.max(1e-6, dot(d, d));
    const { z } = this;
    z.set([...a, ...d, 1 / l2, r0, r1 - r0, weich], this.knochen.length * Z);
    const c = this.von.length - 1;
    this.knochen.push({ stoff, tex, m: along(a, b, ruecken), a, kette: c, laenge: Math.sqrt(l2) });
    this.bis[c] = this.knochen.length;
    // (die Hülle umschließt alle Enden)
    const m: V3 = [0, 0, 0];
    const n = this.bis[c] - this.von[c];
    for (let o = this.von[c] * Z; o < this.bis[c] * Z; o += Z) for (let j = 0; j < 3; j++) m[j] += (z[o + j] + z[o + 3 + j] / 2) / n;
    let r = 0;
    for (let o = this.von[c] * Z; o < this.bis[c] * Z; o += Z) {
      const R = Math.max(z[o + 7], z[o + 7] + z[o + 8]) + 0.6;
      r = Math.max(r, Math.hypot(z[o] - m[0], z[o + 1] - m[1], z[o + 2] - m[2]) + R, Math.hypot(z[o] + z[o + 3] - m[0], z[o + 1] + z[o + 4] - m[1], z[o + 2] + z[o + 5] - m[2]) + R);
    }
    this.huelle.set([...m, r], c * 4);
  }

  // ---------------------------------------------------------------- Auswahl

  /**
   * Wählt die Knochen aus, die ein Kegel um diesen Strahl (Richtung mit Länge 1, vom Ursprung; `kegel` = so viel breiter
   * wird er je cm) berühren kann. Alles Weitere rechnet nur mit ihnen. Liefert, wo es losgeht und endet.
   */
  waehle(dx: number, dy: number, dz: number, kegel: number): [number, number] | null {
    const { wahl, z: A, huelle: H } = this;
    let von = 1e9,
      bis = 0,
      n = 0;
    wahl.ketten = 0;
    for (let c = 0; c < this.von.length; c++) {
      const h = c * 4;
      const th = H[h] * dx + H[h + 1] * dy + H[h + 2] * dz;
      const R = H[h + 3] + 1.6 + kegel * (th + H[h + 3]);
      if (H[h] ** 2 + H[h + 1] ** 2 + H[h + 2] ** 2 - th * th > R * R) continue;
      const anfang = n;
      for (let i = this.von[c], o = i * Z; i < this.bis[c]; i++, o += Z) {
        // kleinster Abstand zwischen Strahl und Knochen
        const bb = 1 / A[o + 6],
          bd = A[o + 3] * dx + A[o + 4] * dy + A[o + 5] * dz,
          ad = A[o] * dx + A[o + 1] * dy + A[o + 2] * dz,
          ab = A[o] * A[o + 3] + A[o + 1] * A[o + 4] + A[o + 2] * A[o + 5];
        const nenner = bb - bd * bd;
        const t = nenner > 1e-6 ? Math.max(0, Math.min(1, (bd * ad - ab) / nenner)) : 0;
        const s = ad + bd * t;
        const e = Math.hypot(A[o] + A[o + 3] * t - dx * s, A[o + 1] + A[o + 4] * t - dy * s, A[o + 2] + A[o + 5] * t - dz * s);
        const r = Math.max(A[o + 7], A[o + 7] + A[o + 8]);
        // (dazu, so weit er in andere übergeht und Schatten in Ritzen wirft)
        if (e > r + 1.7 + kegel * (Math.max(s, ad, ad + bd) + r)) continue;
        for (let j = 0; j < Z; j++) wahl.z[n * Z + j] = A[o + j];
        wahl.nr[n++] = i;
        von = Math.min(von, ad - r - 1, ad + bd - r - 1);
        bis = Math.max(bis, ad + r + 1, ad + bd + r + 1);
      }
      if (n === anfang) continue;
      wahl.von[wahl.ketten] = anfang * Z;
      wahl.bis[wahl.ketten] = n * Z;
      wahl.kette[wahl.ketten++] = c;
    }
    return n ? [Math.max(4, von), bis] : null;
  }

  /** Wählt die Ketten aus, die dieser Stelle näher sind als r. false: es gibt keine. */
  waehleNahe(x: number, y: number, z: number, r: number): boolean {
    const { wahl, z: A, huelle: H } = this;
    let n = 0;
    wahl.ketten = 0;
    for (let c = 0; c < this.von.length; c++) {
      if (Math.hypot(x - H[c * 4], y - H[c * 4 + 1], z - H[c * 4 + 2]) > H[c * 4 + 3] + r) continue;
      wahl.von[wahl.ketten] = n * Z;
      for (let i = this.von[c]; i < this.bis[c]; i++) {
        for (let j = 0; j < Z; j++) wahl.z[n * Z + j] = A[i * Z + j];
        wahl.nr[n++] = i;
      }
      wahl.bis[wahl.ketten] = n * Z;
      wahl.kette[wahl.ketten++] = c;
    }
    return n > 0;
  }

  // ---------------------------------------------------------------- Abstand

  private inKette(q: number, x: number, y: number, z: number): number {
    const A = this.wahl.z,
      bis = this.wahl.bis[q];
    let d = 1e9;
    for (let o = this.wahl.von[q]; o < bis; o += Z) {
      const px = x - A[o],
        py = y - A[o + 1],
        pz = z - A[o + 2],
        bx = A[o + 3],
        by = A[o + 4],
        bz = A[o + 5];
      let t = (px * bx + py * by + pz * bz) * A[o + 6];
      if (t < 0) t = 0;
      else if (t > 1) t = 1;
      const qx = px - bx * t,
        qy = py - by * t,
        qz = pz - bz * t;
      const e = Math.sqrt(qx * qx + qy * qy + qz * qz) - A[o + 7] - A[o + 8] * t;
      const k = A[o + 9],
        v = d - e,
        h = k - (v < 0 ? -v : v);
      if (v > 0) d = e;
      if (h > 0) d -= (h * h) / (4 * k);
    }
    return d;
  }

  /** Abstand zur Haut (innen negativ), nur unter den ausgewählten Knochen */
  abstand(x: number, y: number, z: number): number {
    const { ketten, kette } = this.wahl;
    let q = 0,
      palm = 1e9;
    if (kette[0] === 0) {
      palm = this.inKette(0, x, y, z);
      q = 1;
    }
    let d = palm;
    for (; q < ketten; q++) {
      const w = this.weich[kette[q]];
      let e = this.inKette(q, x, y, z);
      const v = palm - e,
        h = w - (v < 0 ? -v : v);
      if (h > 0) e = (v < 0 ? palm : e) - (h * h) / (4 * w);
      if (e < d) d = e;
    }
    return d;
  }

  /** Welcher Knochen ist dieser Stelle am nächsten? */
  wer(x: number, y: number, z: number): number {
    const { z: A, ketten, bis, nr } = this.wahl;
    let best = 1e9,
      k = 0;
    for (let o = 0; o < bis[ketten - 1]; o += Z) {
      const t = Math.max(0, Math.min(1, ((x - A[o]) * A[o + 3] + (y - A[o + 1]) * A[o + 4] + (z - A[o + 2]) * A[o + 5]) * A[o + 6]));
      const e = Math.hypot(x - A[o] - A[o + 3] * t, y - A[o + 1] - A[o + 4] * t, z - A[o + 2] - A[o + 5] * t) - A[o + 7] - A[o + 8] * t;
      if (e < best) {
        best = e;
        k = nr[o / Z];
      }
    }
    return k;
  }
}
