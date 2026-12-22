// Helfer der Szenarien: ein Trupp Monster rund um den Spieler, an festen Stellen und in festem Zustand.
// Liefert Text für einen eval-Schritt (läuft im Browser). Pfade mit Alternativen, damit dasselbe
// Szenario vor und nach dem Umbau läuft.

/**
 * liste: [Art, Abstand, Winkel zur Blickrichtung (rad), Zusatz], Zusatz = JS mit e, g, h, A, i.
 * Ist die Stelle verbaut (für den ganzen Leib, sonst steckt es fest) oder ohne Sicht, wird der Winkel weitergedreht. Vorgabe: der Spieler hält
 * alles aus, was sonst da ist, verschwindet, und die Monster sind wach (S_CHASE) und bereit.
 */
export const trupp = (liste, { hp = 1e6, leeren = true, wach = true, sicht = true, leben = 500 } = {}) => `(g, h) => {
  const A = g.arena;
  ${hp ? `g.hp = g.maxHp = ${hp};` : ''}
  ${leeren ? 'g.enemies.length = 0;' : ''}
  const out = [];
  const liste = [${liste.map(([t, d, a = 0, f = '']) => `['${t}', ${d}, ${a}, (e, i) => { ${f} }]`).join(', ')}];
  liste.forEach(([t, d, a, f], i) => {
    let x = g.x, z = g.z;
    for (let k = 0; k < 32; k++) {
      const w = g.yaw + a + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.2;
      const X = g.x + Math.cos(w) * d, Z = g.z + Math.sin(w) * d;
      if (X < 1 || Z < 1 || X > A.w - 1 || Z > A.h - 1 || A.collides(X, Z, 0.5) || (${sicht} && !A.los(X, Z, g.x, g.z, A.shot))) continue;
      x = X; z = Z;
      break;
    }
    const e = h.call('brood.spawn|spawn', t, x, z);
    if (${wach}) { e.state = 1; e.t = 0; e.cool = 0; }
    if (${leben}) e.hp = e.maxHp = ${leben};
    f(e, i);
    out.push(e.type, Math.round(e.x * 10), Math.round(e.z * 10));
  });
  return out;
}`;

/** Zustand aller Monster einer Art (oder aller): Zustand, Uhr, Abklingzeit, Lebenspunkte */
export const lage = (art = '') => `(g) => g.enemies${art ? `.filter((e) => e.type === '${art}')` : ''}.map((e) => [e.type, e.state, Math.round(e.t * 1000), Math.round(e.cool * 1000), Math.round(e.hp * 100)])`;

/** Tödlicher Treffer auf das erste Monster der Art (optional: das eine Bedingung erfüllt) */
export const faellt = (art, wenn = 'true') => `(g) => { const e = g.enemies.find((e) => e.type === '${art}' && e.state !== 4 && (${wenn})); if (!e) return null; const s = e.state; g.damage(e, 1e6, 1, 0, e.x, e.y + 0.5, e.z, false); return [s, e.state]; }`;

/**
 * Beliebig viele Schritte, bis die Bedingung gilt – für „mitten im Ausholen“. Gilt sie nach n Schritten noch
 * immer nicht, schlägt der Lauf fehl: sonst wäre das Szenario still an seinem Zweck vorbeigelaufen.
 */
export const bis = (wenn, n = 600) => `(g) => { const idle = { mx: 0, mz: 0, turn: 0, fire: false, alt: false, dash: false }; let k = 0; while (k < ${n} && !(${wenn})) { g.update(1 / 60, idle); k++; } if (!(${wenn})) throw new Error('trat nicht ein: ' + ${JSON.stringify(wenn)}); return k; }`;
