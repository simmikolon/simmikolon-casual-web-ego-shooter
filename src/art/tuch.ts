// Was weht: Hemd, Schleier und Haar des Klageweibs, der Mantel des Alben. Tuch ist hier ein Fächer aus Bahnen; jede treibt Stück für Stück von
// ihrer Naht weg, dorthin, wohin es sie zieht, und weicht dem Leib aus. Verwebt werden sie zu ebenen Flicken (`cloth` in puppe.ts).
import { TAU, type Pose } from './figur';
import { add, dot, len, mix, mul, norm, sub, type V3 } from './puppe';

/** nicht tiefer als y: durch den Boden hängt nichts */
export const low = (o: V3, y: number): V3 => (o[1] < y ? [o[0], y, o[2]] : o);

/** Was weht, geht durch keinen Körperteil hindurch: Kugeln und Kapseln [a, b, Halbmesser], und unten der Boden */
export type Body = [V3, V3, number][];
export function outside(S: Body, r: number): (o: V3) => V3 {
  return (o) => {
    for (const [a, b, R0] of S) {
      const R = R0 + r;
      const d = sub(b, a),
        t = Math.max(0, Math.min(1, dot(sub(o, a), d) / (dot(d, d) || 1)));
      const c = mix(a, b, t),
        e = sub(o, c),
        l = len(e);
      if (l < R && l > 1e-3) o = add(c, mul(e, R / l));
    }
    return low(o, 0.7);
  };
}
export interface Drift {
  /** wohin es zieht: 0,-1,0 = es hängt */
  pull: V3;
  /** ... und um wie viel mehr mit jedem Stück */
  more: number;
  /** vom Leib weg */
  out: V3;
  spread: number;
  side: V3;
  /** wie sehr es sich schlängelt */
  curl: number;
}
/** Eine Bahn treibt von a weg: n Stücke der Länge l (Bildpunkte) */
export function lane(q: Pose, a: V3, n: number, l: number, ph: number, g: Drift, off: (o: V3) => V3): V3[] {
  const o = [a];
  for (let i = 0; i < n; i++) {
    const u = Math.sin(q.wave * TAU - i * 0.95 + ph),
      w = Math.sin(q.wave * TAU - i * 1.35 + ph * 1.7 + 1);
    const flat = a[1] < 1.6;
    let d = add(mul(g.pull, 1 + g.more * i), add(mul(g.out, g.spread + 0.16 * g.curl * u), mul(g.side, 0.24 * g.curl * w)));
    if (flat) d = [d[0], Math.max(d[1], -0.1), d[2]];
    a = off(add(a, mul(norm(d), l)));
    o.push(a);
  }
  return o;
}
