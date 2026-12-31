// Wie viele Kacheln einer Karte in die Textur passen. WebGL2 sichert 256 Lagen zu, fast alle Geräte können 2048. Das Level „Abstieg“
// braucht mehr als 256: Wo es eng wird, behalten die häufigsten Kacheln ihre Lage, und jede seltene leiht sich die der farbähnlichsten.

/** Kachel → Lage. Ist genug Platz, in der Reihenfolge, in der sie vorkommen */
export function lagen(folge: Iterable<number>, max: number, farbe: (id: number) => readonly number[]): Map<number, number> {
  const oft = new Map<number, number>();
  for (const id of folge) oft.set(id, (oft.get(id) ?? 0) + 1);
  const ids = [...oft.keys()];
  if (ids.length <= max) return new Map(ids.map((id, k) => [id, k]));
  ids.sort((a, b) => oft.get(b)! - oft.get(a)!);
  const lay = new Map(ids.slice(0, max).map((id, k) => [id, k]));
  const fest = [...lay].map(([id, k]) => ({ k, f: farbe(id) }));
  for (const id of ids.slice(max)) {
    const f = farbe(id);
    const fern = (o: readonly number[]): number => (o[0] - f[0]) ** 2 + (o[1] - f[1]) ** 2 + (o[2] - f[2]) ** 2;
    lay.set(id, fest.reduce((a, b) => (fern(b.f) < fern(a.f) ? b : a)).k);
  }
  return lay;
}

/** Mittlere Farbe einer Kachel in `data` (n Bytes je Kachel) */
export function mittel(data: Uint8Array, id: number, n: number): number[] {
  const s = [0, 0, 0];
  for (let i = id * n; i < (id + 1) * n; i += 4) for (let c = 0; c < 3; c++) s[c] += data[i + c];
  return s.map((v) => (v * 4) / n);
}
