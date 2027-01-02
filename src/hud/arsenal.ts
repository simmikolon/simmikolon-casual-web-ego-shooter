// Das klassische Arsenal im Bild (game/weapons/arsenal.ts): die Waffe in der Hand – oder zwei, eine an jedem Rand – und ihre Anzeige unten rechts:
// was im Magazin steckt, Patrone für Patrone, was in den Taschen ist, und was sonst noch am Gürtel hängt.
//
// Jede Haltung ist ein gezeichnetes Bild (art/waffen/arsenal/arsenal.ts), an dem der Lauf schon richtig steht. Hier wird nur entschieden, welches
// gerade dran ist (pose), und es wird im Ganzen geschoben: beim Gehen, Schwenken, Wechseln, im Rückstoß. Nie verzerrt oder gedreht – sonst zeigte
// der Lauf nicht mehr aufs Fadenkreuz.
import { type Ansicht, type Bauart, nameVon, type Zeichnung, zeigtPatrone } from '../art/waffen/arsenal/arsenal';
import { seitlich } from '../art/waffen/arsenal/fund';
import type { Patrone } from '../art/waffen/arsenal/munition';
import { ansicht, bereite } from '../art/waffen/arsenal/vorrat';
import { koerne } from '../art/waffen/bank';
import { clamp } from '../core/util';
import { Pix } from '../gfx/pix';
import { stageAt, STAGES } from '../game/data/arms';
import { KALIBER, pulver, stamm, WAFFEN, WAFFEN_IDS, type WaffenId } from '../game/data/arsenal';
import { LEVEL_TIME } from '../game/notes';
import { type Arsenal, DRIN, type Hand, KOMMT, PUMPE, RASTET, SCHNAPPT } from '../game/weapons/arsenal';
import { AUSHOLEN } from '../game/weapons/wurf';
import type { Renderer, RGB } from '../gfx/renderer';
import type { Frame } from './frame';
import { flash, flying, grid, hang, HOT, light, lit, place, smokes, sprite } from './hand';
import { CYAN, DIM, INK, LAV, OFF, radarSpot, RADAR_SCALE, WHITE, YELLOW } from './kit';
import { drawArm, foreseeArm, raised } from './schubarm';

/** Als welche Waffe sie gezeichnet ist: Andere Munition ändert ihr Bild nicht – nur die Patronen, die er dabei in der Hand hat (PATRONEN) */
const BAU: Partial<Record<WaffenId, Bauart>> = { dumdum: 'pistole', spreng: 'flinte', superschrot: 'doppelflinte' };
const bau = (id: WaffenId): Bauart => BAU[id] ?? (id as Bauart);
const PATRONEN: Partial<Record<WaffenId, Patrone>> = { spreng: 'spreng', superschrot: 'super' };

/** Was in jeder Hand zuletzt zu sehen war: Fehlt ein Bild noch, bleibt es stehen */
const shown = new Map<number, [Ansicht, Zeichnung]>();
/** Mündungsfeuer: halbe Größe; und so viel Rauch */
const FEUER: Record<WaffenId, number> = { pistole: 21, flinte: 34, uzi: 16, plasma: 21, chaingun: 24, doppelflinte: 30, raketenwerfer: 38, plasmagewehr: 14, laser: 13, machete: 0, granatwerfer: 27, gravitation: 27, dumdum: 24, spreng: 36, superschrot: 44 };
/** Die Läufe der Doppelflinte: so weit (Bildpunkte) liegt jede Mündung neben der Mitte */
const LAUF_AB = 7;
/** Nach dem Schuss (s): So lange stehen die Klauen offen, so lange ist die Kammer dunkel, bis dahin sammelt sie sich neu */
const PLASMA = [0.06, 0.17, 0.33] as const;

/** Die Doppelflinte beim Laden: bis dahin (Teil der Zeit) diese Haltung, seit wann. FAELLT, RASTET und SCHNAPPT (weapons/arsenal.ts) liegen darin */
const KLAPPT: readonly [number, string, number][] = [
  [0.09, 'lade1', 0], [0.2, 'lade2', 0.09], [0.36, 'lade3', 0.2], [0.54, 'lade4', 0.36], [0.7, 'lade5', 0.54], [0.8, 'lade6', 0.7], [0.93, 'lade7', 0.8],
];

/** So tief (Bildpunkte) hält er den Raketenwerfer beim Laden: Es dauert, und was von vorn kommt, muss er sehen */
const TIEF = 16;
/** Der Raketenwerfer: Man sieht, in wie vielen Kammern noch eine Rakete steckt. Nach dem Schuss rückt die Trommel weiter, im Takt von PUMPE */
function werfer(a: Arsenal, h: Hand, s: number, ruhe: string): Pose {
  const { laden } = a;
  const p = laden.t;
  if (p < 0) {
    // (kostet der Schuss nichts, ist die Trommel danach so voll wie vorher)
    const n = Math.min(a.def.magazin - 1, h.ammo),
      [los, fest] = PUMPE;
    const haltung = s < 0.075 ? 'feuer' + n : s < los ? 'rueck' + n : s < (los + fest) / 2 ? 'rueckt' + n : s < fest ? `rueckt${n}b` : ruhe;
    return { haltung, dx: h.kick * 2.4, dy: h.kick * 5 + (s > fest && s < fest + 0.05 ? 2 : 0) };
  }
  if (laden.phase === 'auf') return p < 0.45 ? { haltung: ruhe, dx: 0, dy: weich(p / 0.45) * 44 } : { haltung: 'lade' + Math.min(a.def.magazin - 1, h.ammo), dx: 30 * (1 - weich((p - 0.45) / 0.55)), dy: TIEF + 60 * (1 - weich((p - 0.45) / 0.55)) };
  const drin = 'lade' + Math.max(0, h.ammo - 1);
  if (laden.phase === 'zu') return p < 0.4 ? { haltung: drin + 'd', dx: 0, dy: TIEF + weich(p / 0.4) * 50 } : { haltung: ruhe, dx: 0, dy: 44 * (1 - weich((p - 0.4) / 0.6)) };
  if (p < DRIN) return { haltung: 'lade' + h.ammo + (p < 0.34 ? '' : 'b'), dx: 0, dy: TIEF };
  return p < 0.78 ? { haltung: drin + 'c', dx: 0, dy: TIEF - 4 * (1 - weich((p - DRIN) / 0.1)) } : { haltung: drin + 'd', dx: 0, dy: TIEF };
}

/** Der Granatwerfer: wie der Raketenwerfer, nur schwenkt seine Trommel zum Laden aus und danach wieder ein */
function revolver(a: Arsenal, h: Hand, s: number, ruhe: string): Pose {
  const { laden } = a;
  const p = laden.t;
  if (p < 0) return werfer(a, h, s, ruhe);
  const offen = 'auf' + h.ammo;
  if (laden.phase === 'auf') return p < 0.4 ? { haltung: ruhe, dx: 0, dy: weich(p / 0.4) * 16 } : { haltung: offen, dx: 0, dy: TIEF + 22 * (1 - weich((p - 0.4) / 0.6)) };
  if (laden.phase === 'zu') return p < 0.3 ? { haltung: offen, dx: 0, dy: TIEF + 8 * weich(p / 0.3) } : { haltung: ruhe, dx: 0, dy: 22 * (1 - weich((p - 0.3) / 0.5)) };
  const drin = 'lade' + Math.max(0, h.ammo - 1);
  if (p < DRIN) return { haltung: 'lade' + h.ammo + (p < 0.36 ? '' : 'b'), dx: 0, dy: TIEF };
  return p < 0.78 ? { haltung: drin + 'c', dx: 0, dy: TIEF - 4 * (1 - weich((p - DRIN) / 0.1)) } : { haltung: drin + 'd', dx: 0, dy: TIEF };
}

/** Der Laser: Solange er brennt, reißt der Schädel das Maul auf, je heißer, desto weiter; danach schließt er es langsam */
function strahlt({ laser }: Arsenal, h: Hand, zeit: number): string {
  const { heiss, an, stoss } = laser;
  // (gibt er alles auf einmal her, steht das Maul so weit offen, wie es geht)
  if (stoss > 0.25) return 'brennt2' + (Math.floor(zeit * 24) & 1 ? 'b' : '');
  if (an && h.ammo > 0 && h.since < 0.12) return 'brennt' + (heiss < 0.35 ? 0 : heiss < 0.8 ? 1 : 2) + (Math.floor(zeit * 24) & 1 ? 'b' : '');
  if (heiss > 0.25) return heiss > 0.6 ? 'heiss' : 'warm';
  return h.ammo <= 0 ? 'leer' : ['ruhe', 'ruhe1', 'ruhe2'][Math.floor(zeit * 5) % 3];
}

/** Die Hiebe der Machete: bis dahin (s) das nächste Bild; das dritte trifft (TRIFFT in weapons/klinge.ts) */
const HIEB = [0.035, 0.07, 0.125, 0.165] as const;
/** `s` = Zeit seit dem Abdrücken. Nach dem ersten ist sie links unten: Kommt kein zweiter, holt er sie außerhalb des Bildes zurück */
function schlaegt({ klinge, wurf }: Arsenal, s: number): Pose {
  const { n, stufe } = klinge;
  const blutig = (haltung: string, dx = 0, dy = 0): Pose => ({ haltung: haltung + (stufe ? '_' + stufe : ''), dx, dy });
  // geworfen: Er holt aus wie zum Hieb von oben, dann ist die Hand leer und unten, bis er sie fängt
  if (wurf.phase === 'holt') return blutig(wurf.t < AUSHOLEN * 0.4 ? 'c0' : wurf.t < AUSHOLEN * 0.8 ? 'c1' : 'c2');
  if (wurf.weg) return blutig('ruhe', 0, 260);
  if (wurf.gefangen < 0.34) return wurf.gefangen < 0.14 ? blutig('holt', 0, 70 * (1 - weich(wurf.gefangen / 0.1))) : blutig('ruhe', 0, 14 * (1 - weich((wurf.gefangen - 0.14) / 0.2)));
  const i = HIEB.findIndex((bis) => s < bis);
  if (i >= 0) return blutig('abc'[n] + i);
  if (n === 0) return s < 0.4 ? blutig('a4', 0, 150 * weich((s - 0.18) / 0.16)) : blutig('ruhe', 0, 150 * (1 - weich((s - 0.4) / 0.22)));
  if (n === 1) return s < 0.22 ? blutig('b3', 60 * weich((s - 0.15) / 0.1)) : s < 0.31 ? blutig('holt', 14 * (1 - weich((s - 0.22) / 0.08))) : s < 0.38 ? blutig('ruhe2') : blutig('ruhe');
  return s < 0.3 ? blutig('c4', 0, 26 * weich((s - 0.16) / 0.14)) : s < 0.44 ? blutig('ruhe2', 0, 40 * (1 - weich((s - 0.3) / 0.14))) : blutig('ruhe');
}

/** Welche Haltung – und wohin geschoben (Bildpunkte; dx nach außen) */
interface Pose {
  haltung: string;
  dx: number;
  dy: number;
}
const weich = (k: number): number => {
  const c = clamp(k, 0, 1);
  return c * c * (3 - 2 * c);
};

/** Die Chaingun: das Bild der Drehung, kalt oder glühend, mit Gurt oder leer. Erst wenn sie steht, erlöschen die Augen */
function laeuft({ laeufe }: Arsenal, h: Hand): string {
  const { bild, fahrt, heiss } = laeufe;
  const glut = heiss > 0.5;
  const n = bild || '';
  if (h.ammo <= 0) return glut ? 'glutleer' + n : 'leer';
  if (h.since < 0.03) return (glut ? 'glutfeuer' : 'feuer') + n;
  return glut ? 'heiss' + n : fahrt > 0 || bild ? 'dreht' + n : 'ruhe';
}

function pose(a: Arsenal, h: Hand, schnell: number, zeit: number): Pose {
  const { laden, paar } = a;
  const id = bau(a.id);
  // (in der Kammer der Plasmakanone tobt es, auch wenn er sie nur hält)
  const ruhe = id === 'chaingun' ? laeuft(a, h) : id === 'laser' ? strahlt(a, h, zeit) : h.ammo <= 0 && (id === 'pistole' || id === 'plasma' || id === 'doppelflinte' || id === 'plasmagewehr') ? 'leer' : id === 'plasma' || id === 'plasmagewehr' ? ['ruhe', 'ruhe1', 'ruhe2'][Math.floor(zeit * 7) % 3] : 'ruhe';
  if (id === 'machete') return schlaegt(a, h.since / schnell);
  if (id === 'granatwerfer' || id === 'gravitation') return revolver(a, h, h.since / schnell, h.ammo < a.def.magazin ? 'ruhe' + h.ammo : 'ruhe');
  if (id === 'raketenwerfer') return werfer(a, h, h.since / schnell, h.ammo < a.def.magazin ? 'ruhe' + h.ammo : 'ruhe');
  if (laden.t < 0) {
    const s = h.since / schnell;
    let haltung = ruhe;
    if (id === 'flinte') {
      const [zu, vor] = PUMPE;
      if (s < 0.06) haltung = 'feuer';
      else if (s < zu - 0.03) haltung = 'rueck';
      else if (s < zu + 0.04 || (s > vor - 0.02 && s < vor + 0.05)) haltung = 'pump1';
      else if (s < vor) haltung = 'pump2';
    } else if (id === 'plasma') {
      if (s < PLASMA[0]) haltung = 'feuer';
      else if (s < PLASMA[1]) haltung = 'rueck';
      else if (s < PLASMA[2] && h.ammo > 0) haltung = 'sammelt';
    } else if (id === 'plasmagewehr') {
      if (s < 0.045) haltung = h.shots & 1 ? 'feuer' : 'feuer1';
      else if (s < 0.075) haltung = 'rueck';
    } else if (id === 'chaingun' || id === 'laser') haltung = ruhe;
    else if (id === 'doppelflinte') {
      if (s < 0.17) haltung = s < 0.075 ? 'feuer' : 'rueck';
    }
    else if (s < (id === 'uzi' ? 0.03 : 0.04)) haltung = 'feuer';
    else if (s < (id === 'uzi' ? 0.056 : 0.095)) haltung = 'rueck';
    return { haltung, dx: h.kick * 2.4, dy: h.kick * (a.def.beide ? 5 : 3.2) };
  }
  const p = laden.t;
  if (id === 'flinte') {
    if (laden.phase === 'auf') return p < 0.45 ? { haltung: 'ruhe', dx: 0, dy: weich(p / 0.45) * 16 } : { haltung: 'lade1', dx: 16 * (1 - weich((p - 0.45) / 0.55)), dy: 40 * (1 - weich((p - 0.45) / 0.55)) };
    if (laden.phase === 'zu') {
      if (!laden.leer) return { haltung: 'ruhe', dx: 0, dy: 26 * (1 - weich(p)) };
      return { haltung: p < 0.22 || (p > 0.62 && p < 0.8) ? 'pump1' : p < 0.8 ? 'pump2' : 'ruhe', dx: 0, dy: 20 * (1 - weich(p * 3)) };
    }
    // (die Hand kommt, drückt sie hinein, und die Waffe gibt einen Ruck nach)
    const haltung = p < 0.34 ? 'lade1' : p < DRIN ? 'lade2' : p < 0.86 ? 'lade3' : 'lade1';
    return { haltung, dx: 0, dy: p > DRIN && p < 0.75 ? -3 : 0 };
  }
  if (id === 'doppelflinte') {
    // er bricht sie auf, die Hülsen springen heraus, zwei neue hinein, ein Ruck, und sie ist zu
    const [, haltung, ab] = KLAPPT.find(([bis]) => p < bis) ?? [1, 'ruhe', 0.95];
    const ruck = haltung === 'lade5' ? -3 : haltung === 'lade7' ? -7 : haltung === 'lade2' ? 6 : 0;
    return { haltung, dx: 0, dy: ruck * (1 - weich((p - ab) / 0.08)) };
  }
  // ein neues Magazin: Sie kippt und kommt zur Mitte, das alte fällt, die linke Hand bringt das volle
  const z = id === 'pistole' && laden.leer ? 'z' : '';
  const ein = (1 - weich(p / 0.13)) ** 1;
  if (!paar) {
    if (p < 0.2) return { haltung: 'lade1' + z, dx: 26 * ein, dy: 44 * ein };
    if (p < 0.45) return { haltung: 'lade2' + z, dx: 0, dy: 0 };
    if (p < RASTET) return { haltung: 'lade3' + z, dx: 0, dy: 0 };
    if (p < SCHNAPPT) return { haltung: 'lade4' + z, dx: 0, dy: -5 * (1 - weich((p - RASTET) / 0.08)) };
    if (p < 0.92) return { haltung: 'lade5', dx: 0, dy: 4 * (1 - weich((p - SCHNAPPT) / 0.06)) };
    return { haltung: ruhe, dx: 0, dy: 6 * (1 - weich((p - 0.92) / 0.08)) };
  }
  // mit einer in jeder Hand: Beide werfen das Magazin ab, sinken aus dem Bild und kommen geladen wieder (die linke einen Hauch später)
  const q = p - (h.side < 0 ? 0.03 : 0);
  if (q < KOMMT) return { haltung: 'lade1' + z, dx: 26 * (1 - weich(q / 0.13)), dy: 44 * (1 - weich(q / 0.13)) + 190 * clamp((q - 0.17) / 0.2, 0, 1) ** 2 };
  return { haltung: q < SCHNAPPT && z ? 'leer' : 'ruhe', dx: 0, dy: 150 * (1 - weich((q - RASTET) / 0.24)) };
}

export function drawArsenal(f: Frame): void {
  const { g } = f;
  const a = g.rules.arsenal!;
  koerne(1);
  light(f);
  foreseeArm(g);
  // was er gleich brauchen könnte, wird schon gezeichnet: was er trägt, und was am Altar schwebt
  for (const b of a.besitz.values()) bereite(bau(b.id), b.haende.length > 1, PATRONEN[b.id]);
  for (const p of g.pickups) if (p.waffe && (WAFFEN[p.waffe].paar || !a.besitz.has(p.waffe))) {
    const b = a.besitz.get(stamm(p.waffe));
    bereite(bau(p.waffe), !!b && (WAFFEN[p.waffe].statt ? b.haende.length > 1 : a.besitz.has(p.waffe)), PATRONEN[p.waffe]);
  }
  for (const h of [...a.haende].sort((x, y) => x.side - y.side)) hold(f, a, h);
  if (a.zweitschuss.haelt) visier(f, a);
  flying(f, a.cases);
  drawArm(f);
}

/** Um das Fadenkreuz vier Ecken: Zielt er mit der Pistole, schließen sie sich, bis es sitzt; merkt er sich Ziele, stehen sie so weit, wie sie greifen */
function visier({ r, ui, cx, H }: Frame, a: Arsenal): void {
  const { ziel, marken } = a.zweitschuss;
  const merkt = a.zweit?.art === 'markiert';
  const sitzt = ziel >= 1;
  const ab = Math.round(merkt ? 11 : 26 - 18 * weich(ziel)),
    lang = merkt ? 3 : 5;
  const c: RGB = sitzt ? [0.75 + 0.25 * a.color[0], 0.75 + 0.25 * a.color[1], 0.75 + 0.25 * a.color[2]] : a.color;
  const glut = sitzt ? 0.7 + 0.3 * Math.sin(ui.clock * 14) : 0.35;
  const y0 = Math.round(H / 2),
    x0 = Math.round(cx);
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
    const x = x0 + sx * ab,
      y = y0 + sy * ab;
    r.hud.fill(sx < 0 ? x : x - lang, y - (sy > 0 ? 1 : 0), lang, 1, c, glut);
    r.hud.fill(x - (sx > 0 ? 1 : 0), sy < 0 ? y : y - lang, 1, lang, c, glut);
  }
  // (so viele hat er schon)
  if (merkt && marken.length) r.hud.text('' + marken.length, x0 + ab + 4, y0 - 4, 1, WHITE, 0, 0.3);
}

/** So weit (Bildpunkte je Bogenmaß) wandert die Uzi mit, wenn sie schwenkt */
const SCHWENK_PX = 38;
function hold(f: Frame, a: Arsenal, h: Hand): void {
  const { r, g } = f;
  const { side } = h;
  const zwei = a.paar;
  const { haltung, dx, dy } = pose(a, h, a.takt, g.time);
  const art = bau(a.id);
  const will: Ansicht = { art, haltung, seite: side, zwei, ...(zeigtPatrone(haltung) && PATRONEN[a.id] && { patrone: PATRONEN[a.id] }) };
  const before = shown.get(side);
  const fremd = !before || before[0].art !== art || before[0].zwei !== zwei;
  let z = ansicht(will);
  let zeigt = will;
  if (!z && fremd) z = ansicht((zeigt = { ...will, haltung: 'ruhe' }), true);
  if (z) shown.set(side, [zeigt, z]);
  else [zeigt, z] = before!;

  const at = hang(f, side);
  // beim Schub nach vorn braucht er den linken Arm: Die Waffe weicht zur Seite, die in der linken Hand (und die mit beiden gehaltene) sinkt ganz weg
  const arm = raised(g.dash);
  // (die in der Mitte sinkt gerade nach unten, die anderen weichen nach außen)
  const both = !!a.def.beide;
  const s = a.sunk * a.sunk;
  // (im Schwenk zieht er sie quer herüber, beide einander entgegen)
  const quer = side * a.zweitschuss.schwenk * SCHWENK_PX;
  const x = at.x + (a.def.mitte ? 0 : grid(quer + side * (dx + s * 26) + arm * (side < 0 ? -40 : 50))),
    y = at.y + grid(dy + s * 150 + arm * (side < 0 || both ? 130 : 14));
  const [mx, my] = z.muendung;
  const feuer = h.since < 0.07 && a.laden.t < 0 && !a.def.klinge;
  // (zwei Läufe, zwei Feuer – feuerte nur einer, nur seines)
  const muendungen = a.def.kipp ? (h.lauf ? [h.lauf * LAUF_AB] : [-LAUF_AB, LAUF_AB]) : [0];
  if (feuer) muendungen.forEach((d, i) => flash(f, h.since, h.shots + i, x + d + Math.round(mx), y + Math.round(my), FEUER[a.id], pulver(a.def) ? undefined : [a.id, a.color]));
  const { bild: pic, spur } = z;
  // (unter der Klinge ihre Spur; die hat kein Blut an sich und ist darum für alle drei dieselbe)
  const s1 = spur && sprite(place(r), 'arsenal_spur_' + zeigt.haltung.split('_')[0], () => spur);
  if (s1) r.hands.sprite2d(s1.name, x + s1.x, y + s1.y, 1, WHITE, 0.12, 1, lit);
  const p = sprite(place(r), 'arsenal_' + nameVon(zeigt), () => pic);
  if (p) r.hands.sprite2d(p.name, x + p.x, y + p.y, 1, WHITE, 0, 1, lit);
  if (z.schirm && a.laden.t < 0) schirm(f, a, h, x + Math.round(z.schirm[0]), y + Math.round(z.schirm[1]));
  // (der Strahl entspringt da, wo das Maul gerade ist)
  if (a.def.strahl) {
    const k = Math.tan(r.fovY / 2) / r.H;
    a.laser.maul = [(x + mx - f.cx) * k, (f.H / 2 - y - my) * k, 0.5];
  }
  // (die Chaingun raucht erst, wenn sie glühend ausläuft, der Laser dampft, wenn er heiß war)
  if ((a.def.dreht ? a.laeufe.heiss > 0.3 && h.since > 0.1 : a.def.strahl ? a.laser.heiss > 0.2 && h.since > 0.1 : !a.def.hagel && pulver(a.def)) && a.laden.t < 0 && a.sunk < 0.2) for (const d of muendungen) smokes(f, h.since, x + d + Math.round(mx), y + Math.round(my), d < 0 ? -1 : side, both ? 1.3 : 0.8);
}

/** So viele Lampen hat der Streifen des Lasers: von Grün bis Weiß */
const LAMPEN = 8;
/** Der kleine Schirm hinten auf der Waffe: Beim Plasmagewehr steht darauf, wie viel noch drin ist, beim Laser, wie heiß er ist */
function schirm({ r, ui }: Frame, a: Arsenal, h: Hand, x: number, y: number): void {
  const out = r.hands;
  if (a.def.strahl) {
    const an = Math.ceil(a.laser.heiss * LAMPEN - 0.05);
    for (let i = 0; i < LAMPEN; i++) {
      const k = i / (LAMPEN - 1);
      const c: RGB = i < an ? [0.25 + 0.75 * k, 1, 0.3 + 0.55 * k * k] : [0.05, 0.13, 0.06];
      out.fill(x - LAMPEN * 2 + i * 4, y - 3, 3, 6, c, i < an ? 0.7 : 0);
    }
    return;
  }
  if (h.ammo <= 0 && Math.floor(ui.clock * 6) & 1) return;
  out.text('' + h.ammo, x + 1, y - 7, 2, h.ammo <= a.def.magazin / 4 ? [1, 0.72, 0.36] : [0.62, 0.8, 1], 0.5, 0.75, false);
}

// ---------------------------------------------------------------- Anzeige

const TROUGH: RGB = [0.14, 0.09, 0.22];
/** So breit ist der Balken des Rauschs; alles steht rechtsbündig darüber, damit die Waffe frei bleibt */
const WIDE = 54;
/** ... links davon steht, wie oft die Punkte zählen */
const BALKEN = WIDE - 16;
/** Patronen: Breite, Höhe, Abstand von einer zur nächsten – und für wie viele Schuss eine steht */
const PATRONE: Record<WaffenId, readonly [number, number, number, number?]> = { pistole: [2, 5, 3], flinte: [4, 6, 6], uzi: [1, 4, 2], plasma: [4, 6, 5], chaingun: [2, 6, 3, 6], doppelflinte: [6, 12, 9], raketenwerfer: [5, 11, 8], plasmagewehr: [3, 6, 4, 3], laser: [3, 6, 4, 8], machete: [0, 0, 0], granatwerfer: [5, 8, 8], gravitation: [7, 9, 10], dumdum: [3, 6, 4], spreng: [5, 8, 7], superschrot: [8, 13, 11] };
/** So lange (s) stehen nach dem Wechseln Name und Gürtel da */
const ZEIGT = 2.2;

/** ∞ */
function endlos(hud: Frame['r']['hud'], x: number, y: number, col: RGB): void {
  for (const [dx, dy, w, h] of [[1, 0, 2, 1], [0, 1, 1, 2], [1, 3, 2, 1], [3, 1, 1, 1], [4, 2, 1, 1], [3, 2, 1, 1], [4, 1, 1, 1], [5, 0, 2, 1], [7, 1, 1, 2], [5, 3, 2, 1]]) hud.fill(x + dx, y + dy, w, h, col, 0.2);
}

export function drawArsenalPanel(f: Frame): void {
  const { r, g, ui, W, H } = f;
  const { hud } = r;
  const a = g.rules.arsenal!;
  const now = stageAt(g.level);
  const x1 = W - 8;
  const blink = (Math.floor(ui.clock * 6) & 1) === 1;
  const col = a.color;
  const od = g.overdrive > 0;

  // ---- Rausch: So viel zählen gerade die Punkte (im Deathmatch zählen nur Kills: Da steht hier, wie lange der Overdrive noch hält)
  const y = H - 12;
  const pulse = od ? 0.6 + 0.4 * Math.sin(ui.clock * 14) : 1;
  const c: RGB = [now.col[0] * pulse, now.col[1] * pulse, now.col[2] * pulse];
  const x0 = x1 - BALKEN;
  if (!g.match || od) {
    hud.fill(x0 - 1, y - 1, BALKEN + 2, 5, INK);
    hud.fill(x0, y, BALKEN, 3, TROUGH);
    const full = Math.round(BALKEN * (g.match ? Math.min(1, g.overdrive / 8) : g.heat));
    if (full > 0) hud.fill(x0, y, full, 3, c, 0.12 + g.heat * 0.14);
  }
  if (!g.match) {
    for (const s of STAGES) if (s.at > 0) hud.fill(x0 + Math.round(BALKEN * s.at), y, 1, 3, g.heat >= s.at ? INK : OFF);
    const up = g.notes.levelT > 0 ? LEVEL_TIME - g.notes.levelT : -1;
    const fades = g.fading > 0 && Math.floor(ui.clock * 10) & 1;
    hud.text('X' + g.level, x0 - 4, y - 2, 1, fades ? OFF : up >= 0 && up < 0.25 ? WHITE : now.col, 1, 0.4);
  }

  // ---- Magazin und Vorrat: groß, was drinsteckt, daneben, was noch in den Taschen ist
  const { ammo, size, loading } = a;
  const spare = a.spare();
  const { klinge } = a.def;
  const ay = y - 19;
  const low = ammo <= size / 4;
  const got = a.got.cal && a.got.cal === a.def.kaliber ? Math.max(0, 1 - a.got.t / 0.6) : 0;
  const rest = spare === Infinity ? '/' : '/' + spare;
  const sx = x1 - hud.textWidth(rest) - (spare === Infinity ? 9 : 0);
  if (spare === Infinity && !klinge) endlos(hud, x1 - 8, ay + 8, LAV);
  if (!klinge) hud.text(rest, sx, ay + 6, 1, spare === 0 ? (blink ? HOT : OFF) : got > 0 ? WHITE : spare < size ? [1, 0.62, 0.3] : LAV, 0, got);
  if (!klinge) hud.text('' + ammo, sx - 3, ay, 2, loading ? DIM : od ? YELLOW : ammo === 0 ? (blink ? HOT : OFF) : low ? HOT : WHITE, 1, (low || od) && !loading ? 0.4 : 0.1);

  // ---- Patrone für Patrone, je Hand eine Reihe
  const [pw, ph, step, je = 1] = PATRONE[a.id];
  const { magazin, hagel, dreht, kipp } = a.def;
  const zahl = Math.ceil(magazin / je);
  let py = ay - 3;
  // (die Machete hat nichts zu zählen als ihre Hiebe: der hellste kommt als Nächster, der dritte ist der schwere)
  if (klinge) {
    py = ay + 8;
    const { next, n } = a.klinge;
    const eben = a.haende[0].since < 0.12;
    for (const [i, w] of [7, 7, 13].entries()) {
      const px = x1 - 29 + i * 8 - 1,
        an = i <= next || (eben && i <= n);
      hud.fill(px - 1, py - 1, w + 2, 5, INK);
      hud.fill(px, py, w, 3, eben && i === n ? WHITE : an ? col : TROUGH, eben && i === n ? 0.9 : i === next ? 0.3 : 0);
    }
    py -= 3;
  } else for (const h of a.haende) {
    py -= ph + 1;
    const wide = zahl * step - (step - pw);
    const px = x1 - wide;
    hud.fill(px - 1, py - 1, wide + 2, ph + 1, INK);
    for (let i = 0; i < zahl; i++) {
      const da = i * je < h.ammo;
      // (die eben verschossene blitzt noch auf)
      const eben = (kipp ? !da && i < h.ammo + (h.auf ?? 2) : i * je === h.ammo) && h.since < 0.09;
      if (da || eben) hud.fill(px + i * step, py, pw, ph - 1, eben ? WHITE : col, eben ? 0.9 : 0.15);
      else hud.fill(px + i * step, py + ph - 2, pw, 1, OFF);
      const fuss = ph > 8 ? 3 : 1;
      if (da && pulver(a.def) && (dreht || !hagel)) hud.fill(px + i * step, py + ph - 1 - fuss, pw, fuss, [0.85, 0.6, 0.22], 0.1);
    }
  }

  // ---- Darüber der Gürtel: Wechselt er, stehen Name und Waffen da, sonst nur ihre Tasten
  // (auf dem Touchscreen stehen dort schon die Knöpfe)
  const zeigt = !ui.touch && (a.held < ZEIGT || a.next !== null);
  let gy = sorten(f, a, x1, py) - 10,
    gx = x1;
  if (zeigt) {
    hud.text(a.werte().name, x1, gy - 1, 1, col, 1, a.held < 0.5 ? 0.8 : 0.35);
    gy -= 11;
  }
  if (a.besitz.size > 1) {
    // (hat er nur die Munition gewechselt, genügt die Reihe davor)
    if (zeigt && !(a.next ? stamm(a.next) === stamm(a.id) : a.blieb)) gy = liste(f, a, x1, gy - 5);
    else gx = tasten(f, a, x1, gy);
  }
  if (!ui.touch && !zeigt) zweitens(f, a, gx - 5, gy);
  const ty = zeigt ? gy : a.besitz.size > 1 ? gy - 12 : py - 11;

  // ---- was zu tun ist
  const say = (s: string, tint: RGB, glow = 0.3): void => hud.text(s, x1, ty, 1, tint, 1, glow);
  if (a.got.t < 1.2 && a.got.cal && a.got.n > 0) say('+' + a.got.n + ' ' + KALIBER[a.got.cal].name, KALIBER[a.got.cal].col, 0.6);
  else if (low && a.canLoad && !ui.touch && !kipp) say(ui.pad ? 'X: RELOAD' : 'R: RELOAD', blink ? col : LAV, 0.2);
  calls(f, a);
}

/** Links neben dem Gürtel eine Maus mit ihrer rechten Taste, wenn die Waffe in der Hand mit ihr etwas tut: Sie leuchtet, solange es gerade ginge, und
 * blitzt auf, wenn es geschieht. Beim Granatwerfer steht daneben, wie viele Granaten draußen sind (mit Touch-Steuerung leuchtet stattdessen der Knopf) */
function zweitens({ r, ui }: Frame, a: Arsenal, x: number, y: number): void {
  if (!a.zweit) return;
  const { hud } = r;
  const an = a.zweitBereit,
    eben = a.zweitSeit < 0.12;
  const c = a.color;
  const n = a.zweit.art === 'zuendet' ? a.granaten.list.length : 0;
  if (n) {
    x -= hud.textWidth('' + n);
    hud.text('' + n, x, y, 1, WHITE, 0, 0.3);
    x -= 3;
  }
  const name = ui.pad ? 'k_LT' : 'k_maus_r';
  const q = hud.rects[name];
  hud.sprite2d(name, x - q.w, y - 1, 1, eben ? WHITE : an ? [0.35 + 0.65 * c[0], 0.35 + 0.65 * c[1], 0.35 + 0.65 * c[2]] : [0.4, 0.38, 0.5], eben ? 0.9 : an ? 0.4 : 0);
}

/** Munition, als einzelne Patrone, die Spitze links: vorn, was herausfliegt, dann Hülse und Rand */
const PATRONE_BILD: Partial<Record<WaffenId, readonly string[]>> = {
  pistole: ['..###.######.#', '.####.999999.9', '#####.######.#', '#####.888888.8', '.####.777777.7', '..###.666666.6'],
  // (die Spitze ist eingesägt und biegt sich auf)
  dumdum: ['##.##.######.#', '.####.999999.9', '..###.######.#', '..###.888888.8', '.####.777777.7', '##.##.666666.6'],
  flinte: ['############.####', '999999999999.9999', '############.####', '############.####', '888888888888.8888', '777777777777.7777', '666666666666.6666'],
  // (vorn schaut der Zünder heraus)
  spreng: ['....#########.###', '..#.999999999.999', '###.#########.###', '###.#########.###', '###.888888888.888', '..#.777777777.777', '....666666666.666'],
  doppelflinte: ['############.###', '888888888888.888', '777777777777.777', '................', '############.###', '888888888888.888', '777777777777.777'],
  // (länger, dicker, mit hohem Fuß)
  superschrot: ['############.######', '############.######', '888888888888.888888', '777777777777.777777', '...................', '############.######', '############.######', '888888888888.888888', '777777777777.777777'],
  granatwerfer: ['..#####.########.##', '.######.99999999.99', '#######.########.##', '#######.########.##', '#######.88888888.88', '#######.77777777.77', '.######.77777777.77', '..#####.66666666.66'],
  // (vorn der Käfig um die Kugel)
  gravitation: ['....###.########.##', '..##.##.99999999.99', '.##.###.########.##', '###.##..########.##', '##.###..88888888.88', '.##.###.77777777.77', '..##.##.77777777.77', '....###.66666666.66'],
};
function patrone(id: WaffenId): Pix {
  const bild = PATRONE_BILD[id]!;
  const p = new Pix(bild[0].length, bild.length);
  bild.join('').split('').forEach((c, i) => c !== '.' && p.d.set([0, 1, 2, 3].map((k) => (k === 3 || c === '#' ? 255 : 25 * +c)), i * 4));
  return p;
}

/** Klein am Gürtel: hell genug, dass jede Farbe darauf steht. Besondere Munition ist dort eine Patrone neben ihrer Waffe */
function zeichen(id: WaffenId): Pix {
  if (WAFFEN[id].statt) return patrone(id);
  const p = seitlich(id, 600);
  for (let i = 0; i < p.d.length; i += 4) p.d.fill(Math.round(255 * Math.min(1, 0.5 + (p.d[i] + p.d[i + 1] + p.d[i + 2]) / 700)), i, i + 3);
  return p;
}

/** ... und wie es im Atlas heißt (null: dort ist gerade kein Platz) */
export function waffenbild(r: Renderer, id: WaffenId): string | null {
  const name = 'guertel_' + id;
  return r.rects[name] || r.addSprite(name, zeichen(id)) ? name : null;
}

/** Hat er für die Waffe in der Hand mehr als eine Sorte Munition, stehen sie über dem Magazin nebeneinander: Die geladene leuchtet, an jeder steht, wie
 * viel davon noch da ist. Liefert, wo es darüber weitergeht */
function sorten({ r, ui }: Frame, a: Arsenal, x1: number, y: number): number {
  const alle = a.sorten();
  if (alle.length < 2) return y;
  const { hud } = r;
  const now = a.next ?? a.id;
  const eben = a.blieb && a.held < 0.35;
  const reihe = alle.flatMap((id) => {
    const name = 'sorte_' + id;
    if (!r.rects[name] && !r.addSprite(name, patrone(id))) return [];
    const n = a.bleibt(id),
      zahl = n === Infinity ? '' : '' + n;
    return [{ id, name, q: r.rects[name], n, zahl, w: zahl ? hud.textWidth(zahl) : 9 }];
  });
  // (davor die Taste dazu; am Gamepad und auf dem Touchscreen gibt es dafür Knöpfe)
  const taste = ui.touch || ui.pad ? 0 : 9;
  const breit = reihe.reduce((b, { q, w }) => b + q.w + 3 + w + 6, taste - 6);
  let x = x1 - breit;
  // (dunkler Grund: Sie steht oft mitten auf der Waffe)
  hud.fill(x - 2, y - 13, breit + 3, 12, INK);
  if (taste) hud.text('T', x, y - 11, 1, LAV);
  x += taste;
  for (const { id, name, q, n, zahl, w } of reihe) {
    const { col } = WAFFEN[id];
    const on = id === now;
    const tint: RGB = on ? (eben ? WHITE : col) : n <= 0 ? OFF : [col[0] * 0.5, col[1] * 0.5, col[2] * 0.5];
    hud.sprite2d(name, x, y - 7 - Math.round(q.h / 2), 1, tint, on ? (eben ? 0.9 : 0.35) : 0);
    const zx = x + q.w + 3;
    if (zahl) hud.text(zahl, zx, y - 11, 1, on ? WHITE : n <= 0 ? OFF : LAV, 0, on ? 0.2 : 0);
    else endlos(hud, zx, y - 9, on ? WHITE : LAV);
    if (on) hud.fill(x, y - 2, q.w + 3 + w, 1, col, 0.5);
    x = zx + w + 6;
  }
  return y - 14;
}

/** Höhe einer Zeile der Liste – trägt er viel, rücken sie zusammen, damit sie unter dem Radar bleibt –, und so weit vom Rand stehen ihre Tasten */
const ZEILE = 17,
  RADAR_BIS = 68,
  SPALTE = 46;

interface Stueck {
  id: WaffenId;
  on: boolean;
  leer: boolean;
  zwei: boolean;
}
/** Alles, was er trägt, Taste für Taste: Die in der Hand leuchtet, wofür nichts mehr da ist, ist fast erloschen. Teilen sich zwei eine Taste, stehen sie nebeneinander */
function traegt(a: Arsenal): { platz: number; hier: Stueck[] }[] {
  const now = a.next ?? a.id;
  const da = WAFFEN_IDS.filter((id) => a.besitz.has(id));
  return [...new Set(da.map((id) => WAFFEN[id].platz))].map((platz) => ({
    platz,
    hier: da.filter((id) => WAFFEN[id].platz === platz).map((id) => ({ id, on: id === now, leer: a.bleibt(id) <= 0, zwei: a.besitz.get(id)!.haende.length > 1 })),
  }));
}

/** Beim Wechseln: eine Zeile je Taste, am Rand übereinander, wo sie die in der Hand nicht verdecken. `y` = die unterste; liefert, wo es darüber weitergeht */
function liste({ r }: Frame, a: Arsenal, x1: number, y: number): number {
  const { hud } = r;
  const alle = traegt(a).reverse();
  const zeile = Math.min(ZEILE, Math.floor((y - RADAR_BIS) / Math.max(1, alle.length - 1)));
  for (const { platz, hier } of alle) {
    let x = x1;
    for (const { id, on, leer, zwei } of [...hier].reverse()) {
      const tint: RGB = on ? WAFFEN[id].col : leer ? OFF : LAV;
      const name = waffenbild(r, id);
      if (!name) continue;
      const q = r.rects[name],
        at = y - Math.round(q.h / 2);
      x -= q.w;
      hud.sprite2d(name, x + 1, at + 1, 1, INK);
      if (zwei) hud.sprite2d(name, x - 3, at - 3, 1, [tint[0] * 0.6, tint[1] * 0.6, tint[2] * 0.6], on ? 0.2 : 0);
      hud.sprite2d(name, x, at, 1, tint, on ? 0.35 : 0);
      x -= 5;
    }
    const on = hier.some((s) => s.on);
    hud.text('' + platz, Math.min(x1 - SPALTE, x - 5), y - 3, 1, on ? WHITE : hier.every((s) => s.leer) ? OFF : DIM, 0, on ? 0.4 : 0);
    y -= zeile;
  }
  return y;
}

/** Sonst nur ihre Tasten, nebeneinander. Liefert, wo es links beginnt */
function tasten({ r }: Frame, a: Arsenal, x1: number, y: number): number {
  const { hud } = r;
  let x = x1;
  for (const { platz, hier } of traegt(a).reverse()) {
    const on = hier.find((s) => s.on),
      col = on && WAFFEN[on.id].col;
    x -= 5;
    hud.text('' + platz, x, y, 1, col ?? (hier.every((s) => s.leer) ? OFF : DIM), 0, on ? 0.4 : 0);
    if (col) hud.fill(x, y + 8, 5, 1, col, 0.4);
    x -= 5;
  }
  return x + 5;
}

/** Am Fadenkreuz: die Tasten, solange man sie noch nicht kennt */
function calls({ g, r, ui, cx, H }: Frame, a: Arsenal): void {
  const { hud } = r;
  const { cry } = g.notes;
  if (cry.t < cry.time) return;
  if (g.dash.tipT > 0 && g.dash.count === 0) {
    if (Math.floor(ui.clock * 5) & 1) hud.text(ui.touch ? 'BOTTOM RIGHT BUTTON: DASH!' : ui.pad ? 'A: DASH!' : 'SHIFT: DASH!', cx, H / 2 + 24, 1, CYAN, 0.5, 0.8);
  }
  // (über dem Fadenkreuz: Darunter läge er halb hinter der Waffe)
  else if (a.tipT > 0 && a.zweit) hud.text((ui.touch ? 'RIGHT BUTTON ' : ui.pad ? 'LT ' : 'RIGHT-CLICK ') + a.zweit.sagt, cx, H / 2 - 34, 1, a.color, 0.5, 0.5 * Math.min(1, a.tipT * 2));
}

const spot = { x: 0, y: 0 };
/** Munition auf dem Radar; wer knapp ist, sieht die nächste auch von weit her */
export function radarMunition({ g, r, ui }: Frame, cx: number, cy: number): void {
  const { low } = g.rules.arsenal!;
  for (const p of g.pickups) {
    if (p.kind !== 'mun' || (!low && Math.hypot(p.x - g.x, p.z - g.z) * RADAR_SCALE > 18)) continue;
    radarSpot(g, p.x, p.z, spot);
    const big = low && Math.floor(ui.clock * 5) & 1 ? 3 : 2;
    r.hud.fill(Math.round(cx + spot.x - big / 2), Math.round(cy + spot.y - big / 2), big, big, KALIBER[p.cal!].col, 0.7);
  }
}
