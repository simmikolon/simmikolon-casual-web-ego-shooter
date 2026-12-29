// Woher Verstärkung kommt, wenn Menschen das Haus halten: durch Treppenhäuser und Aufzüge (Turm und Überfall).
import { rand } from '../../core/util';
import type { Game } from '../game';

/** so nah an einem Zugang (oder mit freier Sicht darauf) kommt dort gerade niemand */
const ENTRY_NEAR = 6.5;

/**
 * Wo der Nächste antritt: in einem dieser Zugänge, dem der Spieler nicht gerade vor der Tür steht. Sind ihm alle zu nah, wartet
 * er (null) – mit `force` nimmt er den fernsten.
 */
export function muster(g: Game, entries: readonly { x: number; z: number }[], force: boolean): { x: number; z: number } | null {
  const A = g.arena;
  let pick: { x: number; z: number } | null = null,
    far: { x: number; z: number } | null = null;
  let farD = -1,
    n = 0;
  for (const p of entries) {
    // (aus einem Flügel, der noch verriegelt ist, kommt niemand)
    if (!A.reachable(p.x, p.z)) continue;
    const d = Math.hypot(p.x - g.x, p.z - g.z);
    if (d > farD) {
      farD = d;
      far = p;
    }
    if (d < ENTRY_NEAR || A.los(p.x, p.z, g.x, g.z, A.shot)) continue;
    // unter denen, die taugen, entscheidet der Zufall – so kommt sie nicht immer von derselben Seite
    n++;
    if (Math.random() * n < 1) pick = p;
  }
  const at = pick ?? (force ? far : null);
  if (!at) return null;
  // ein paar Schritte verteilt, damit sie nicht ineinander stehen
  for (let tries = 0; tries < 6; tries++) {
    const x = at.x + rand(-0.9, 0.9),
      z = at.z + rand(-1.2, 1.2);
    if (!A.collides(x, z, 0.42)) return { x, z };
  }
  return { x: at.x, z: at.z };
}
