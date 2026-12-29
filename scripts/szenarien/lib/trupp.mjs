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

/** Der Spieler steht an dieser Stelle (x, z) und sieht dorthin (Grad; 0 = Osten, 90 = Süden) */
export const stelle = (x, z, grad = 0) => `(g) => { g.place(${x}, ${z}, ${(grad * Math.PI) / 180}); return [g.x, g.z, g.y]; }`;

/** Zustand aller Monster einer Art (oder aller): Zustand, Uhr, Abklingzeit, Lebenspunkte */
export const lage = (art = '') => `(g) => g.enemies${art ? `.filter((e) => e.type === '${art}')` : ''}.map((e) => [e.type, e.state, Math.round(e.t * 1000), Math.round(e.cool * 1000), Math.round(e.hp * 100)])`;

/** Tödlicher Treffer auf das erste Monster der Art (optional: das eine Bedingung erfüllt) */
export const faellt = (art, wenn = 'true') => `(g) => { const e = g.enemies.find((e) => e.type === '${art}' && e.state !== 4 && (${wenn})); if (!e) return null; const s = e.state; g.damage(e, 1e6, 1, 0, e.x, e.y + 0.5, e.z, false); return [s, e.state]; }`;

const idle = (c) => `{ mx: 0, mz: 0, turn: 0, fire: false, alt: false, dash: false, ${c} }`;

/**
 * Beliebig viele Schritte, bis die Bedingung gilt – für „mitten im Ausholen“. Gilt sie nach n Schritten noch
 * immer nicht, schlägt der Lauf fehl: sonst wäre das Szenario still an seinem Zweck vorbeigelaufen.
 * c = was der Spieler dabei drückt, etwa 'fire: true'.
 */
export const bis = (wenn, n = 600, c = '') => `(g, h) => { const idle = ${idle(c)}; let k = 0; while (k < ${n} && !(${wenn})) { g.update(1 / 60, idle); k++; } if (!(${wenn})) throw new Error('trat nicht ein: ' + ${JSON.stringify(wenn)}); return k; }`;

/** n Schritte, in denen der Spieler etwas drückt: 'fire: true', 'alt: true', 'swap: true', 'auto: true', 'mz: 1' … */
export const halten = (n, c = 'fire: true') => `(g) => { for (let k = 0; k < ${n}; k++) g.update(1 / 60, ${idle(c)}); return ${n}; }`;

/** Gilt die Bedingung hier nicht, schlägt der Lauf fehl. wert = was dazu in die Messung soll */
export const gilt = (wenn, wert = '1') => `(g, h) => { if (!(${wenn})) throw new Error('gilt nicht: ' + ${JSON.stringify(wenn)}); return ${wert}; }`;

/** Nichts Neues kommt nach (Atempause ohne Ende – spawnT allein genügt nicht, wenn niemand mehr steht), nichts liegt herum */
export const ruhe = "(g) => { const D = typeof g.director === 'object' ? g.director : g; D.nextWave = D.calmT = 1e9; D.off = true; g.enemies.length = 0; g.pickups.length = 0; return 0; }";

/** ein Klageschrei d Schritt vor dem Spieler, seitlich um s versetzt */
export const schrei = (d, s = 0) => `(g.shots.list ?? g.shots).push({ x: g.x + Math.cos(g.yaw) * ${d} - Math.sin(g.yaw) * ${s}, y: g.y + 0.7, z: g.z + Math.sin(g.yaw) * ${d} + Math.cos(g.yaw) * ${s}, vx: 0, vy: 0.001, vz: 0, life: 4, kind: 7, dmg: 3, owner: null });`;
export const SCHREIE = "(g.shots.list ?? g.shots).filter((s) => s.kind === 7 && s.life > 0).length";
/** vor einen heilen Versuchstank stellen, d Schritt entfernt und mit freier Bahn */
export const zumTank = (d) => `(g) => {
  const A = g.arena;
  for (const t of g.lab.tanks) for (let k = 0; k < 16; k++) {
    const a = k * 0.3927, x = t.x + Math.cos(a) * ${d}, z = t.z + Math.sin(a) * ${d};
    let frei = t.down <= 0 && !A.collides(x, z, 0.4);
    for (let r = 0.7; r < ${d} && frei; r += 0.2) frei = !A.isSolid(t.x + Math.cos(a) * r, t.z + Math.sin(a) * r);
    if (!frei) continue;
    g.place(x, z, a + Math.PI);
    return [Math.round(x * 10), Math.round(z * 10), t.kind];
  }
  throw new Error('kein Tank mit freier Bahn');
}`;
/** nah vor eine Mauer, Blick darauf (mit Versatz, damit es schräg abprallt) */
export const zurMauer = (d, schief = 0.25) => `(g) => { const A = g.arena; for (let k = 0; k < 64; k++) { const a = k * 0.0982; const r = A.ray(g.x, g.z, Math.cos(a), Math.sin(a), 30, A.shot); if (r < 3 || r > 14) continue; g.place(g.x + Math.cos(a) * (r - ${d}), g.z + Math.sin(a) * (r - ${d}), a + ${schief}); return [Math.round(g.x * 10), Math.round(g.z * 10)]; } throw new Error('keine Mauer'); }`;

/**
 * Das Bild dieses Augenblicks muss zeigen, was gemeint ist – `h.drawn('sprite')`, `h.lit(…)`, `licht(…)` –, sonst
 * schlägt der Lauf fehl. wert = was dazu in die Messung soll
 */
export const zeigt = (wenn, wert = '1') => `(g, h) => { h.paint(); if (!(${wenn})) throw new Error('nicht im Bild: ' + ${JSON.stringify(wenn)}); return ${wert}; }`;

/** Bedingung für zeigt: ein Licht mit diesem Radius und dieser Farbe (nur ihr Verhältnis zählt: die Helligkeit schwankt) */
export const licht = (radius, [r, g, b]) => {
  const m = Math.max(r, g, b);
  return `h.lit((x, y, z, R, r, g, b) => { const m = Math.max(r, g, b); return m > 0 && Math.abs(R - ${radius}) < 1e-4 && Math.abs(r / m - ${r / m}) + Math.abs(g / m - ${g / m}) + Math.abs(b / m - ${b / m}) < 1e-4; }) > 0`;
};

/** Der Schub: Restzeit und Zähler – auf Ständen vor game/dash.ts hingen sie am Spiel selbst (g.dash war dort der Auslöser) */
export const SCHUB = '(g.dash.t ?? g.dashT)';
export const SCHUEBE = '(g.dash.count ?? g.dashes)';
/** ... sofort bereit, und so lange (s) nicht */
export const LADEN = "if (typeof g.dash === 'function') g.dashCool = 0; else g.dash.refill();";
export const sperren = (s) => `if (typeof g.dash === 'function') g.dashCool = ${s}; else { g.dash.charges = 0; g.dash.cool = g.dash.wait = ${s}; }`;
