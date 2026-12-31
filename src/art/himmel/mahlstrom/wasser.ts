// Der Wirbel um den Mond und das Wasser der Wellen.
import { HOCH, lagen, rausch, RUND, stufe } from '../feld';

/**
 * Die Arme des Wirbels, abgewickelt: x läuft einmal um ihn herum, y von innen (0) nach außen (HOCH). Was hier senkrecht steht, windet
 * der Shader zur Spirale. Lange Fäden, dazwischen Lücken, in denen die Sterne stehen.
 */
export function arme(x: number, y: number): number {
  const u = x / RUND,
    q = y / HOCH;
  const w = rausch(u * 24, q * 5, 24, 711) - 0.5;
  const faeden = lagen(u + w * 0.02, q * 3.2 + 4, 26, 4, 721),
    fein = lagen(u + w * 0.012, q * 7 + 2, 96, 2, 731);
  // drei große Arme, ungleich breit
  const arm = 0.5 + 0.5 * Math.cos((u * 3 + 0.06 * Math.sin(q * 5)) * Math.PI * 2) + 0.35 * (rausch(u * 7, q * 2, 7, 741) - 0.5);
  const d = 0.62 * faeden + 0.38 * fein + (arm - 0.5) * 0.42;
  return stufe(0.4, 0.86, d) * stufe(1, 0.62, q) * stufe(-0.02, 0.05, q);
}

/** Schlieren in den Wellen: das Wasser zieht schräg den Hang hinauf, dem Kamm entgegen */
export function schlieren(x: number, y: number): number {
  const u = (x + y * 1.5) / RUND;
  const w = rausch(u * 30, y * 0.05, 30, 751) - 0.5;
  return stufe(0.4, 0.78, 0.6 * lagen(u + w * 0.012, y * 0.03 + w, 40, 3, 761) + 0.4 * lagen(u, y * 0.16, 120, 2, 771));
}
