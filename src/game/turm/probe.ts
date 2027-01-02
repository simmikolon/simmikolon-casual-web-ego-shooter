// Wie voll der Turm ist: die eine Schraube für alles, was dort kommt. Die Etagen sind noch nicht ausgewogen; bis dahin ist er absichtlich
// leerer, damit man ihn zu sehen bekommt. Die Arenen berührt das nicht.
//
// `menge` gilt für das Kontingent der Wellen, für den Takt des Nachschubs, dafür, wie viele zugleich da sind, und für die festen Trupps (Lauernde,
// Hinterhalte, Alarm, Lüftung). `schaden` gilt für das, was man einsteckt. 1 = so, wie die Etagen ursprünglich gedacht waren.
// Zum Vergleichen: ?andrang=1 (oder jede andere Zahl) stellt die Menge für diesen Besuch.
import type { Difficulty } from '../difficulty';

const STUFEN: Record<string, { menge: number; schaden: number }> = {
  novize: { menge: 0.4, schaden: 0.7 },
  pilger: { menge: 0.5, schaden: 0.8 },
  templer: { menge: 0.7, schaden: 0.9 },
  maertyrer: { menge: 1, schaden: 1 },
};

/** Gesetzt von ?andrang (app/app.ts) */
export const probe: { menge: number | null } = { menge: null };

const mengeIn = (d: Difficulty): number => probe.menge ?? STUFEN[d.id]?.menge ?? 1;

/** Der Schwierigkeitsgrad, wie er im Turm gilt */
export function imTurm(d: Difficulty): Difficulty {
  const menge = mengeIn(d);
  // (wo weniger fallen, kostet ein Segen auch weniger Seelen: Man wird gleich schnell stärker)
  return { ...d, flow: d.flow * menge, souls: d.souls * menge, hurt: d.hurt * (probe.menge === null ? (STUFEN[d.id]?.schaden ?? 1) : 1) };
}

/** So viele kommen von einem festen Trupp: mindestens einer */
export const trupp = (d: Difficulty, n: number): number => Math.max(1, Math.round(n * mengeIn(d)));
