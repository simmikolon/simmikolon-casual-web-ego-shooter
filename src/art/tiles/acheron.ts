// Kacheln der Konzernzentrale ACHERON (Modus Überfall): weißes Verbundpaneel mit Lichtfugen, Sichtbeton, lebende Wände, Glas bis
// unter die Decke – und dahinter, was der Besucher nie zu sehen bekommt: Labor, Rechenzentrum, Reaktor.
//
// Jedes Abteil hat sein Licht: im Empfang kühles Weiß und Grün, im Großraum die Reste einer Nachtschicht, im Labor blendet es,
// im Rechenzentrum glimmen nur Dioden, und am Reaktor leuchtet die Hausfarbe des Konzerns – ein giftiges Gelbgrün (LIME).
//
// Wände sind eine Kachel je Meter Höhe (siehe game/raid/kit.ts). Möbel sind einen halben Schritt hoch: von ihrer Seite sieht man
// die untere Hälfte der Kachel; was höher ist, zeigt die ganze.
import { Pix, ramp, emi, type Col } from '../../gfx/pix';
import { mulberry32 } from '../../core/util';
import { tileNoise } from './common';
import { T, TILE } from './ids';
import { INK, bevel, write } from './turm';

// ---------------------------------------------------------------- Farben

const WEISS = ramp('#363d47', '#5a6470', '#808b97', '#a2adb8', '#bfc9d1', '#dde4e9');
const GRAPH = ramp('#090b0f', '#13161c', '#1e232b', '#2b323c', '#3c4550', '#55606d');
const BETON = ramp('#202327', '#33373d', '#484d55', '#5e646d', '#777e87', '#949ba3');
const OAK = ramp('#22140b', '#3b2413', '#58371d', '#754c2a', '#92663a', '#ae8250');
const GLASS = ramp('#040a0e', '#08131a', '#0f2029', '#19303c', '#274856', '#437080');
const MOOS = ramp('#050f08', '#0a2010', '#113218', '#1a4a22', '#29682e', '#438a3f', '#75b85a');
const SOIL = ramp('#0b0806', '#17110c', '#251b13', '#36281b');
const FILZ = ramp('#0b1415', '#132324', '#1c3335', '#274547', '#36595b');
const STAHL = ramp('#07090c', '#10141a', '#1b212a', '#2a323d', '#3f4a57', '#5e6b79', '#8b98a5');
const FLIES = ramp('#22332f', '#36504a', '#4f7068', '#6c9087', '#8eb0a6', '#b4cfc6');
const EPOX = ramp('#4c5863', '#6d7a86', '#8e9ba6', '#aab6bf', '#c2ccd3', '#dbe2e6');
const RUBY = ramp('#1c0508', '#36090e', '#560f15');
/** was leuchtet */
const LIME = ['#24400a', '#5f9410', '#a8ec2a', '#e6ffa8'].map((c) => emi(c));
const ICE = ['#0f2a36', '#3a869e', '#94ddf0', '#eafcff'].map((c) => emi(c));
const COOL = ['#4c5c6a', '#9db0bf', '#d6e4ee', '#ffffff'].map((c) => emi(c));
const WARM = ['#6e4216', '#cf8e40', '#ffd08e', '#fff0d6'].map((c) => emi(c));
const GROW = ['#36093a', '#86208a', '#dc4ade', '#ffbaf8'].map((c) => emi(c));
const BLUE = ['#051330', '#0d368e', '#2a74f6', '#a2ccff'].map((c) => emi(c));
const AMBR = ['#543205', '#b87010', '#ffb02c', '#ffe29a'].map((c) => emi(c));
const NIGHT = ['#02040e', '#050a1c', '#0a122c', '#111d40', '#1b2b56'].map((c) => emi(c));
const WIN = ['#ffcf7c', '#ffe6ae', '#9ad2ff', '#c8ff8a'].map((c) => emi(c));

const pick = (R: Col[], i: number): Col => R[Math.max(0, Math.min(R.length - 1, Math.round(i)))];
const tile = (paint: (p: Pix) => void): Pix => {
  const p = new Pix(TILE, TILE);
  paint(p);
  return p;
};

// ---------------------------------------------------------------- Bausteine

/** Fläche: Grundton mit wenig Korn, dazu große, weiche Wolken */
function plain(p: Pix, R: Col[], base: number, seed: number, amount = 0.05, cloud = 0.4, x0 = 0, y0 = 0, w = TILE, h = TILE): void {
  const rng = mulberry32(seed);
  const n = tileNoise(seed, 3, 3);
  for (let y = y0; y < y0 + h; y++) {
    for (let x = x0; x < x0 + w; x++) {
      const r = rng(),
        c = n((x + 0.5) / TILE, (y + 0.5) / TILE);
      p.set(x, y, pick(R, base + (c > 1 - cloud * 0.6 ? 1 : c < cloud * 0.6 ? -1 : 0) + (r < amount ? -1 : r > 1 - amount * 0.6 ? 1 : 0)));
    }
  }
}

/** Leuchtfuge: ein heller Kern mit einem Hof auf dem Grund daneben */
function strip(p: Pix, x: number, y: number, w: number, h: number, L: Col[], halo = true): void {
  if (halo) {
    if (w >= h) {
      p.rect(x, y - 1, w, 1, L[0]);
      p.rect(x, y + h, w, 1, L[0]);
    } else {
      p.rect(x - 1, y, 1, h, L[0]);
      p.rect(x + w, y, 1, h, L[0]);
    }
  }
  p.rect(x, y, w, h, L[2]);
}

/** Laub: Blättchen in Schichten, vorn hell */
function leaves(p: Pix, seed: number, x0: number, y0: number, w: number, h: number, count: number, glow: Col | null = null): void {
  const rng = mulberry32(seed);
  for (let i = 0; i < count; i++) {
    const t = i / count;
    const x = x0 + Math.floor(rng() * w),
      y = y0 + Math.floor(rng() * h);
    const c = pick(MOOS, 1 + t * 4 + (rng() < 0.2 ? 1 : 0));
    const lo = pick(MOOS, t * 3);
    const wrap = (a: number): number => x0 + ((((a - x0) % w) + w) % w);
    const put = (a: number, b: number, k: Col): void => {
      if (b >= y0 && b < y0 + h) p.set(wrap(a), b, k);
    };
    put(x, y, c);
    put(x + 1, y, c);
    put(x, y + 1, lo);
    if (rng() < 0.6) put(x - 1, y, c);
    if (rng() < 0.5) put(x + 1, y + 1, lo);
    if (rng() < 0.3) put(x, y - 1, pick(MOOS, 3 + t * 3));
    if (glow && rng() < 0.04) put(x, y, glow);
  }
}

/** Kleines Bild auf einem Schirm: 0 Kurve, 1 Balken, 2 Text, 3 Körper im Umriss, 4 Karte, 5 Kreis */
function screen(p: Pix, x: number, y: number, w: number, h: number, kind: number, L: Col[], seed: number): void {
  const rng = mulberry32(seed);
  p.rect(x, y, w, h, emi(0x03080c));
  if (kind === 0) {
    let v = h * 0.6;
    for (let i = 1; i < w - 1; i++) {
      v = Math.max(1, Math.min(h - 2, v + (rng() - 0.5) * 3 - (i % 9 === 4 ? h * 0.35 : i % 9 === 5 ? -h * 0.35 : 0)));
      p.set(x + i, y + v, L[2]);
      for (let j = Math.floor(v) + 1; j < h - 1; j += 2) p.set(x + i, y + j, L[0]);
    }
  } else if (kind === 1) {
    for (let i = 1; i < w - 2; i += 3) {
      const b = 1 + Math.floor(rng() * (h - 3));
      p.rect(x + i, y + h - 1 - b, 2, b, L[1]);
      p.rect(x + i, y + h - 1 - b, 2, 1, L[2]);
    }
  } else if (kind === 2) {
    for (let j = 1; j < h - 1; j += 2) p.rect(x + 1 + (j % 4 === 3 ? 2 : 0), y + j, 2 + Math.floor(rng() * (w - 6)), 1, rng() < 0.2 ? L[2] : L[1]);
  } else if (kind === 3) {
    const cx = x + (w >> 1);
    p.disc(cx + 0.5, y + 2.5, 1.6, 1.6, L[2]);
    p.rect(cx - 1, y + 4, 3, Math.max(2, h * 0.36), L[1]);
    p.line(cx - 3, y + 5, cx - 3, y + 4 + h * 0.35, L[1]);
    p.line(cx + 3, y + 5, cx + 3, y + 4 + h * 0.35, L[1]);
    p.rect(cx - 1, y + 4 + Math.floor(h * 0.36), 1, h * 0.3, L[1]);
    p.rect(cx + 1, y + 4 + Math.floor(h * 0.36), 1, h * 0.3, L[1]);
    p.set(cx, y + 5, L[3]);
  } else if (kind === 4) {
    for (let k = 0; k < w * h * 0.3; k++) p.set(x + 1 + Math.floor(rng() * (w - 2)), y + 1 + Math.floor(Math.abs(rng() + rng() - 1) * (h - 2)), L[rng() < 0.15 ? 2 : 0]);
    p.rect(x + Math.floor(w * 0.6), y + Math.floor(h * 0.4), 2, 2, L[3]);
  } else {
    const r = Math.min(w, h) / 2 - 1.5;
    for (let a = 0; a < 44; a++) p.set(x + w / 2 + Math.cos(a / 7) * r, y + h / 2 + Math.sin(a / 7) * r, a < 30 ? L[2] : L[0]);
    p.rect(x + (w >> 1) - 1, y + (h >> 1) - 1, 2, 2, L[3]);
  }
}

/** Das Zeichen des Konzerns: ein Nachen im Ring – zwei Bögen und ein Mast */
function mark(p: Pix, cx: number, cy: number, r: number, c: Col): void {
  for (let a = 0; a < r * 10; a++) {
    const t = (a / (r * 10)) * Math.PI * 2;
    if (Math.abs(Math.sin(t) - 0.35) > 0.16) p.set(cx + Math.cos(t) * r, cy + Math.sin(t) * r, c);
  }
  for (let i = -r * 0.62; i <= r * 0.62; i++) p.set(cx + i, cy + r * 0.42 - (i * i) / (r * 2.2) * 0.6, c);
  p.line(cx, cy - r * 0.58, cx, cy + r * 0.3, c);
}

// ---------------------------------------------------------------- Böden

/** Geschliffener Terrazzo in großen Platten: eine Fuge an zwei Kanten, feine Splitter */
function terrazzo(seed: number, base: number): Pix {
  return tile((p) => {
    plain(p, WEISS, base, seed, 0.03, 0.3);
    const rng = mulberry32(seed * 7);
    for (let i = 0; i < 46; i++) p.set(rng() * TILE, rng() * TILE, pick(rng() < 0.3 ? BETON : WEISS, base + (rng() < 0.5 ? -2 : 1)));
    p.rect(0, 0, TILE, 1, WEISS[1]);
    p.rect(0, 0, 1, TILE, WEISS[1]);
  });
}

function carpet(seed: number, lane = false): Pix {
  return tile((p) => {
    const rng = mulberry32(seed);
    const n = tileNoise(seed, 4, 4);
    for (let y = 0; y < TILE; y++) {
      for (let x = 0; x < TILE; x++) {
        // Barcode-Muster: Streifen, die alle 16 Punkte die Richtung wechseln
        const q = ((x >> 4) + (y >> 4)) & 1;
        const s = q ? x : y;
        const v = n((x + 0.5) / TILE, (y + 0.5) / TILE);
        p.set(x, y, pick(GRAPH, 1.8 + (s % 5 === 0 ? 0.8 : 0) + (v > 0.62 ? 0.7 : v < 0.35 ? -0.7 : 0) + (rng() < 0.08 ? 0.8 : 0)));
      }
    }
    if (lane) for (let y = 0; y < TILE; y++) for (let x = 12; x < 20; x++) p.set(x, y, pick(FILZ, 1.6 + ((x + y) % 4 === 0 ? 1 : 0) + (x === 12 || x === 19 ? 1.4 : 0)));
  });
}

/** Stahlplatten: Raute im Wechsel, Schrauben an den Ecken */
function deck(seed: number, plate: boolean): Pix {
  return tile((p) => {
    plain(p, STAHL, 2, seed, 0.08, 0.6);
    if (plate) {
      for (let y = 3; y < 30; y += 5) {
        for (let x = 3 + ((y / 5) & 1) * 3; x < 30; x += 6) {
          const d = ((x + y) >> 1) & 1;
          p.line(x, y + (d ? 2 : 0), x + 2, y + (d ? 0 : 2), STAHL[3]);
        }
      }
    }
    bevel(p, 0, 0, TILE, TILE, STAHL[3], STAHL[0]);
    for (const [x, y] of [[2, 2], [28, 2], [2, 28], [28, 28]]) {
      p.rect(x, y, 2, 2, STAHL[4]);
      p.set(x + 1, y + 1, STAHL[0]);
    }
  });
}

function floors(list: Pix[]): void {
  list[T.AC_TERRA] = terrazzo(9101, 3);
  list[T.AC_TERRA2] = terrazzo(9102, 2.6);
  list[T.AC_INLAY_X] = tile((p) => {
    p.blit(terrazzo(9103, 3), 0, 0);
    p.rect(0, 13, TILE, 6, GRAPH[1]);
    strip(p, 0, 15, TILE, 2, LIME);
  });
  list[T.AC_INLAY_Z] = tile((p) => {
    p.blit(terrazzo(9104, 3), 0, 0);
    p.rect(13, 0, 6, TILE, GRAPH[1]);
    strip(p, 15, 0, 2, TILE, LIME);
  });
  list[T.AC_OAKF] = tile((p) => {
    const rng = mulberry32(9105);
    for (let k = 0; k < 4; k++) {
      const off = Math.floor(rng() * TILE);
      for (let x = 0; x < 8; x++) {
        let c = 2 + rng() * 1.2;
        for (let y = 0; y < TILE; y++) {
          if (rng() < 0.12) c = 1.8 + rng() * 1.5;
          p.set(k * 8 + x, y, x === 7 || y === off ? OAK[0] : pick(OAK, c));
        }
      }
    }
  });
  const plaza = (seed: number, led = false): Pix =>
    tile((p) => {
      plain(p, GRAPH, 2.4, seed, 0.12, 0.7);
      p.rect(0, 0, TILE, 1, GRAPH[0]);
      p.rect(0, 0, 1, TILE, GRAPH[0]);
      p.rect(16, 0, 1, 16, GRAPH[0]);
      p.rect(0, 16, TILE, 1, GRAPH[0]);
      if (led) strip(p, 0, 7, TILE, 1, ICE);
    });
  list[T.AC_PLAZA] = plaza(9106);
  list[T.AC_PLAZA2] = plaza(9107);
  list[T.AC_PLAZA_LED] = plaza(9108, true);
  list[T.AC_CARPET] = carpet(9109);
  list[T.AC_CARPET2] = carpet(9110);
  list[T.AC_CARPET_LANE] = carpet(9111, true);
  list[T.AC_HEX] = tile((p) => {
    const rng = mulberry32(9112);
    for (let y = 0; y < TILE; y++) {
      for (let x = 0; x < TILE; x++) {
        const r = Math.floor(y / 8),
          u = (x + (r & 1) * 4) % 8,
          v = y % 8;
        const edge = v === 0 || (u === 0 && v > 1) || (v === 1 && (u === 0 || u === 7));
        const tone = ((r * 5 + Math.floor((x + (r & 1) * 4) / 8) * 3) % 7) === 2;
        p.set(x, y, edge ? GRAPH[1] : tone ? pick(FILZ, 3 + (rng() < 0.1 ? 1 : 0)) : pick(WEISS, 2.4 + (u + v < 5 ? 0.6 : 0) - (rng() < 0.05 ? 1 : 0)));
      }
    }
  });
  const epoxy = (seed: number, base: number): Pix =>
    tile((p) => {
      plain(p, EPOX, base, seed, 0.02, 0.35);
      p.rect(0, 0, TILE, 1, EPOX[1]);
      p.rect(0, 1, TILE, 1, EPOX[4]);
      p.rect(0, 0, 1, TILE, EPOX[1]);
    });
  list[T.AC_LABF] = epoxy(9113, 3);
  list[T.AC_LABF2] = tile((p) => {
    p.blit(epoxy(9114, 2.6), 0, 0);
    const rng = mulberry32(9115);
    // Schleifspuren von Rollen und Absätzen
    for (let k = 0; k < 3; k++) {
      let x = rng() * 28,
        y = rng() * 28;
      for (let i = 0; i < 9; i++) p.set((x += 0.9), (y += rng() - 0.5), EPOX[2]);
    }
  });
  list[T.AC_LABF_MARK] = tile((p) => {
    p.blit(epoxy(9116, 3), 0, 0);
    for (let x = 0; x < TILE; x++) for (let y = 12; y < 20; y++) p.set(x, y, (x + y) % 12 < 6 ? 0x1a1c1f : 0xc9a21c);
  });
  list[T.AC_GRATING] = tile((p) => {
    p.rect(0, 0, TILE, TILE, GRAPH[0]);
    for (let y = 0; y < TILE; y += 4) p.rect(0, y, TILE, 2, STAHL[3]);
    for (let x = 0; x < TILE; x += 8) p.rect(x, 0, 1, TILE, STAHL[4]);
    for (let y = 2; y < TILE; y += 8) for (let x = 3; x < TILE; x += 8) p.set(x, y, GROW[0]);
    bevel(p, 0, 0, TILE, TILE, STAHL[4], STAHL[1]);
  });
  const op = (drain: boolean): Pix =>
    tile((p) => {
      const rng = mulberry32(drain ? 9118 : 9117);
      for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) p.set(x, y, x % 8 === 0 || y % 8 === 0 ? FLIES[0] : pick(FLIES, 2.6 + (x % 8 < 3 && y % 8 < 3 ? 0.8 : 0) - (rng() < 0.05 ? 1 : 0)));
      if (!drain) return;
      p.disc(16, 16, 7, 7, STAHL[2]);
      for (let x = 10; x < 23; x += 2) p.rect(x, 11, 1, 10, GRAPH[0]);
      for (let k = 0; k < 60; k++) {
        const a = rng() * 6.28,
          r = 4 + rng() * rng() * 13;
        p.set(16 + Math.cos(a) * r, 16 + Math.sin(a) * r, RUBY[Math.floor(rng() * 3)]);
      }
    });
  list[T.AC_OPF] = op(false);
  list[T.AC_OPF_DRAIN] = op(true);
  const raised = (seed: number, holes: boolean, led = false): Pix =>
    tile((p) => {
      plain(p, STAHL, 2.6, seed, 0.05, 0.4);
      bevel(p, 0, 0, TILE, TILE, STAHL[4], STAHL[0]);
      if (holes) for (let y = 4; y < 29; y += 4) for (let x = 4; x < 29; x += 4) p.rect(x, y, 2, 2, (x + y) % 12 === 0 ? BLUE[1] : BLUE[0]);
      if (led) strip(p, 1, 15, 30, 2, BLUE);
    });
  list[T.AC_RAISED] = raised(9119, false);
  list[T.AC_RAISED2] = raised(9120, true);
  list[T.AC_RAISED_LED] = raised(9121, false, true);
  list[T.AC_DECK] = deck(9122, true);
  list[T.AC_DECK2] = deck(9123, false);
  list[T.AC_DECK_GLOW] = tile((p) => {
    p.rect(0, 0, TILE, TILE, LIME[0]);
    const n = tileNoise(9124, 4, 4);
    for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) if (n(x / TILE, y / TILE) > 0.56) p.set(x, y, LIME[1]);
    for (let y = 0; y < TILE; y += 5) p.rect(0, y, TILE, 2, STAHL[2]);
    for (let x = 0; x < TILE; x += 8) p.rect(x, 0, 2, TILE, STAHL[3]);
    bevel(p, 0, 0, TILE, TILE, STAHL[4], STAHL[1]);
  });
  list[T.AC_HAZARD] = tile((p) => {
    p.blit(deck(9125, false), 0, 0);
    for (let y = 2; y < 30; y++) for (let x = 2; x < 30; x++) if ((x + y) % 16 < 8) p.set(x, y, (x * 7 + y * 3) % 11 === 0 ? 0x7a6010 : 0xb08a16);
  });
  list[T.AC_SLUICEF] = tile((p) => {
    p.rect(0, 0, TILE, TILE, GRAPH[0]);
    for (let y = 0; y < TILE; y += 3) p.rect(0, y, TILE, 1, STAHL[4]);
    for (let x = 0; x < TILE; x += 16) p.rect(x, 0, 2, TILE, STAHL[3]);
    strip(p, 14, 0, 1, TILE, ICE);
  });
}

// ---------------------------------------------------------------- Wände

/** Verbundpaneel: 0 unten mit Lichtfuge am Sockel, 1 mit Wartungsklappe, 2 darüber, 3 oben mit Lichtband */
function panel(R: Col[], seed: number, kind: number, L: Col[], base = 3): Pix {
  return tile((p) => {
    plain(p, R, base, seed, 0.02, 0.25);
    p.rect(0, 0, 1, TILE, R[1]);
    p.rect(1, 0, 1, TILE, pick(R, base + 1));
    p.rect(0, 0, TILE, 1, kind === 2 ? pick(R, base - 1) : R[1]);
    if (kind <= 1) {
      p.rect(0, 25, TILE, 1, R[1]);
      p.rect(0, 26, TILE, 6, GRAPH[1]);
      strip(p, 0, 28, TILE, 1, L);
    }
    if (kind === 1) {
      p.rect(8, 6, 16, 13, R[1]);
      p.rect(9, 7, 14, 11, pick(R, base - 1));
      for (let y = 9; y < 17; y += 2) p.rect(11, y, 7, 1, R[0]);
      p.rect(20, 9, 1, 1, L[3]);
      p.rect(20, 11, 1, 1, L[1]);
    }
    if (kind === 3) {
      p.rect(0, 5, TILE, 6, GRAPH[1]);
      strip(p, 0, 7, TILE, 2, COOL);
    }
  });
}

/** Lamellen: Eiche vor schwarzem Filz */
function slats(seed: number, foot: boolean): Pix {
  return tile((p) => {
    const rng = mulberry32(seed);
    for (let x = 0; x < TILE; x++) {
      const u = x % 4;
      let c = 3 + rng();
      for (let y = 0; y < TILE; y++) {
        if (rng() < 0.1) c = 2.6 + rng() * 1.6;
        p.set(x, y, u === 3 ? GRAPH[0] : u === 2 ? pick(OAK, c - 1.6) : pick(OAK, u === 0 ? c + 0.6 : c));
      }
    }
    if (foot) {
      p.rect(0, 28, TILE, 4, GRAPH[1]);
      strip(p, 0, 29, TILE, 1, WARM);
    }
  });
}

/** Sichtbeton: Schalungsfugen, Ankerlöcher, Schlieren */
function concrete(seed: number, base: number, foot: boolean, stain: boolean): Pix {
  return tile((p) => {
    plain(p, BETON, base, seed, 0.1, 0.8);
    p.rect(0, 0, TILE, 1, BETON[1]);
    p.rect(0, 0, 1, TILE, BETON[1]);
    for (const [x, y] of [[7, 7], [24, 7], [7, 24], [24, 24]]) {
      p.rect(x, y, 2, 2, BETON[0]);
      p.set(x, y + 2, BETON[4]);
    }
    const rng = mulberry32(seed + 5);
    if (stain) for (let k = 0; k < 5; k++) {
      const x = Math.floor(rng() * TILE);
      const n = 8 + rng() * 20;
      for (let y = 0; y < n; y++) if (rng() < 0.8) p.set(x, y, pick(BETON, base - 1.2));
    }
    if (foot) p.rect(0, 29, TILE, 3, BETON[0]);
  });
}

/** Stadt hinter Glas: Türme, Fenster, tiefer Dunst – `y0` ist die Traufe der höchsten Häuser */
function skyline(p: Pix, seed: number, y0: number, up: boolean): void {
  const rng = mulberry32(seed);
  for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) p.set(x, y, NIGHT[up ? 1 + (y > 20 ? 1 : 0) : 2 + (y > 14 ? 1 : 0)]);
  if (up) {
    for (let k = 0; k < 5; k++) p.set(rng() * TILE, rng() * 14, NIGHT[4]);
  }
  for (let k = 0; k < 7; k++) {
    const w = 4 + Math.floor(rng() * 7),
      x = Math.floor(rng() * TILE) - 3,
      y = y0 + Math.floor(rng() * 14);
    p.rect(x, y, w, TILE - y, NIGHT[k < 3 ? 1 : 0]);
    for (let j = y + 2; j < TILE; j += 2) for (let i = x + 1; i < x + w - 1; i += 2) if (rng() < 0.34) p.set(i, j, rng() < 0.25 ? WIN[Math.floor(rng() * 4)] : NIGHT[4]);
    if (rng() < 0.4) p.set(x + (w >> 1), y - 1, rng() < 0.5 ? LIME[2] : AMBR[2]);
  }
}
const curtain = (seed: number, up: boolean): Pix =>
  tile((p) => {
    skyline(p, seed, up ? 20 : 2, up);
    const rng = mulberry32(seed + 1);
    // Regen am Glas
    for (let k = 0; k < 7; k++) {
      const x = Math.floor(rng() * TILE);
      const y = rng() * 22;
      for (let i = 0; i < 4 + rng() * 6; i++) p.set(x, y + i, NIGHT[4]);
    }
    p.rect(0, 0, 2, TILE, STAHL[2]);
    p.rect(0, 0, 1, TILE, STAHL[4]);
    if (!up) {
      p.rect(0, 28, TILE, 4, STAHL[1]);
      p.rect(0, 28, TILE, 1, STAHL[4]);
    } else p.rect(0, 0, TILE, 1, STAHL[3]);
  });

/** Die Fassade von außen: dunkles Glas in schmalen Lisenen, dahinter brennt hier und da noch Licht */
function facade(kind: number): Pix {
  return tile((p) => {
    for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) p.set(x, y, pick(GLASS, 1.4 + ((x + y * 0.7) % 41 < 5 ? 1 : 0) + (y < 3 ? 1 : 0)));
    if (kind === 1) {
      p.rect(3, 4, 27, 24, COOL[0]);
      p.rect(3, 4, 27, 3, COOL[1]);
      p.rect(3, 22, 27, 6, GLASS[2]);
      p.rect(8, 13, 3, 12, GRAPH[1]);
      p.disc(9.5, 11.5, 2, 2, GRAPH[1]);
      p.rect(18, 17, 9, 1, GRAPH[2]);
      p.rect(20, 12, 5, 4, ICE[1]);
    }
    for (const x of [0, 16]) {
      p.rect(x, 0, 2, TILE, STAHL[2]);
      p.rect(x, 0, 1, TILE, STAHL[4]);
    }
    p.rect(0, 29, TILE, 3, STAHL[1]);
    p.rect(0, 29, TILE, 1, STAHL[3]);
    if (kind === 2) {
      // Band zwischen den Geschossen: die Hausfarbe läuft einmal um den Bau
      p.rect(0, 0, TILE, TILE, GRAPH[1]);
      p.rect(0, 0, TILE, 1, STAHL[4]);
      p.rect(0, 20, TILE, 1, GRAPH[3]);
      strip(p, 0, 12, TILE, 2, LIME);
    }
  });
}

function walls(list: Pix[]): void {
  list[T.AC_PANEL] = panel(WEISS, 9201, 0, COOL);
  list[T.AC_PANEL2] = panel(WEISS, 9202, 1, COOL);
  list[T.AC_PANEL_UP] = panel(WEISS, 9203, 2, COOL);
  list[T.AC_PANEL_TOP] = panel(WEISS, 9204, 3, COOL);
  list[T.AC_SLAT] = slats(9205, true);
  list[T.AC_SLAT_UP] = slats(9206, false);
  const moss = (seed: number, foot: boolean): Pix =>
    tile((p) => {
      p.rect(0, 0, TILE, TILE, MOOS[0]);
      leaves(p, seed, 0, 0, TILE, TILE, 300);
      const rng = mulberry32(seed + 3);
      // ein Farn oder zwei, die aus der Wand hängen
      for (let k = 0; k < 2; k++) {
        const x = 5 + rng() * 22,
          y = 3 + rng() * 14;
        for (let i = 0; i < 11; i++) {
          p.set(x + i * 0.4, y + i, MOOS[5]);
          p.set(x + i * 0.4 - 1 - (i % 3), y + i, MOOS[4]);
          p.set(x + i * 0.4 + 1 + (i % 3), y + i, MOOS[4]);
        }
      }
      if (foot) {
        p.rect(0, 27, TILE, 5, GRAPH[1]);
        p.rect(0, 27, TILE, 1, GRAPH[4]);
      }
    });
  list[T.AC_MOSS] = moss(9207, true);
  list[T.AC_MOSS2] = moss(9208, true);
  list[T.AC_MOSS_UP] = moss(9209, false);
  list[T.AC_BETON] = concrete(9210, 3, true, false);
  list[T.AC_BETON2] = concrete(9211, 2.7, true, true);
  list[T.AC_BETON_UP] = concrete(9212, 2.8, false, true);
  list[T.AC_FAC] = facade(0);
  list[T.AC_FAC_LIT] = facade(1);
  list[T.AC_FAC_DARK] = tile((p) => {
    p.blit(facade(0), 0, 0);
    for (let y = 1; y < 28; y += 3) p.rect(18, y, 12, 1, GLASS[0]);
  });
  list[T.AC_FAC_BAND] = facade(2);
  list[T.AC_CITY] = curtain(9213, false);
  list[T.AC_CITY2] = curtain(9219, false);
  list[T.AC_CITY_UP] = curtain(9216, true);
  const felt = (seed: number, foot: boolean, badge: boolean): Pix =>
    tile((p) => {
      const rng = mulberry32(seed);
      for (let y = 0; y < TILE; y++) {
        for (let x = 0; x < TILE; x++) {
          // Rauten aus Filz, jede mit Licht von oben links
          const u = (x + y) % 16,
            v = (x - y + 64) % 16;
          p.set(x, y, pick(FILZ, 2 + (u < 2 || v < 2 ? -1.4 : u < 5 ? 0.8 : v > 12 ? -0.6 : 0) + (rng() < 0.12 ? 0.6 : 0)));
        }
      }
      if (foot) {
        p.rect(0, 28, TILE, 4, GRAPH[1]);
        p.rect(0, 28, TILE, 1, FILZ[4]);
      }
      if (badge) {
        p.rect(7, 5, 18, 14, GRAPH[0]);
        screen(p, 8, 6, 16, 12, 0, ICE, seed);
      }
    });
  list[T.AC_FELT] = felt(9220, true, false);
  list[T.AC_FELT2] = felt(9221, true, true);
  list[T.AC_FELT_UP] = felt(9222, false, false);
  // Pinnwand: Haftnotizen, Diagramme – und Fotos, die einer durchgestrichen hat
  list[T.AC_PIN] = tile((p) => {
    p.blit(felt(9223, true, false), 0, 0);
    p.rect(2, 2, 28, 20, WEISS[4]);
    bevel(p, 2, 2, 28, 20, WEISS[5], WEISS[2]);
    const rng = mulberry32(9224);
    const notes = [0xd8c840, 0xd87ab0, 0x7ac0d8, 0x8ad07a];
    for (let k = 0; k < 9; k++) p.rect(4 + rng() * 21, 4 + rng() * 13, 3, 3, notes[k % 4]);
    for (let k = 0; k < 3; k++) {
      const x = 5 + k * 9;
      p.rect(x, 9, 6, 7, GRAPH[2]);
      p.disc(x + 3, 12, 1.6, 1.8, 0xa88a74);
      if (k !== 1) {
        p.line(x, 9, x + 5, 15, 0x201418);
        p.line(x + 5, 9, x, 15, 0x201418);
      }
    }
    p.line(6, 19, 26, 18, GRAPH[3]);
  });
  const glass = (up: boolean): Pix =>
    tile((p) => {
      for (let y = 0; y < TILE; y++) {
        for (let x = 0; x < TILE; x++) {
          const d = (x + y * 0.55 + (up ? 6 : 0)) % 37;
          const frost = !up && y > 9 && y < 23;
          p.set(x, y, frost ? pick(GLASS, 3.6 + ((x + y) & 1 ? 0.7 : 0) - (y % 5 === 0 ? 1.4 : 0)) : pick(GLASS, d < 3 ? 3.4 : d < 9 ? 2 : 1.4));
        }
      }
      p.rect(0, 0, 1, TILE, STAHL[5]);
      p.rect(1, 0, 1, TILE, STAHL[1]);
      if (up) p.rect(0, 0, TILE, 1, STAHL[4]);
      else {
        p.rect(0, 29, TILE, 3, STAHL[1]);
        p.rect(0, 29, TILE, 1, STAHL[5]);
      }
    });
  list[T.AC_GLASSW] = glass(false);
  list[T.AC_GLASSW_UP] = glass(true);

  // ---- Labor
  list[T.AC_LAB] = panel(EPOX, 9230, 0, ICE, 3.4);
  list[T.AC_LAB2] = tile((p) => {
    p.blit(panel(EPOX, 9231, 0, ICE, 3.4), 0, 0);
    // Gasanschlüsse und ein Bildschirm für die Vitalwerte
    p.rect(4, 4, 24, 13, STAHL[1]);
    screen(p, 5, 5, 15, 11, 0, ICE, 9232);
    for (let k = 0; k < 3; k++) p.rect(22, 6 + k * 3, 4, 2, [LIME[2], AMBR[2], ICE[2]][k]);
    for (let k = 0; k < 4; k++) {
      p.disc(6.5 + k * 6, 21.5, 1.8, 1.8, STAHL[5]);
      p.set(6 + k * 6, 21, STAHL[0]);
    }
  });
  list[T.AC_LAB_UP] = panel(EPOX, 9233, 2, ICE, 3.4);
  list[T.AC_LAB_LIGHT] = tile((p) => {
    p.blit(panel(EPOX, 9234, 2, ICE, 3.4), 0, 0);
    p.rect(3, 3, 26, 24, COOL[1]);
    p.rect(4, 4, 24, 22, COOL[2]);
    p.rect(3, 14, 26, 1, COOL[0]);
    p.rect(15, 3, 1, 24, COOL[0]);
  });
  // Schrank voller Proben: Gläser, in denen etwas schwimmt
  list[T.AC_LAB_CAB] = tile((p) => {
    p.rect(0, 0, TILE, TILE, EPOX[2]);
    p.rect(2, 1, 28, 26, GRAPH[0]);
    const rng = mulberry32(9235);
    for (let r = 0; r < 3; r++) {
      const y = 2 + r * 8;
      p.rect(2, y + 7, 28, 1, EPOX[4]);
      p.rect(2, y - 1, 28, 1, ICE[1]);
      for (let k = 0; k < 5; k++) {
        const x = 4 + k * 5,
          L = rng() < 0.4 ? LIME : rng() < 0.5 ? AMBR : ICE;
        if (rng() < 0.15) continue;
        p.rect(x, y + 1, 4, 6, L[0]);
        p.rect(x, y + 1, 4, 1, EPOX[3]);
        p.rect(x + 1, y + 3 + Math.floor(rng() * 2), 2, 2, 0x9a6a60);
        p.set(x, y + 3, L[2]);
      }
    }
    p.rect(15, 1, 1, 26, EPOX[3]);
    p.rect(0, 27, TILE, 5, GRAPH[1]);
    strip(p, 0, 29, TILE, 1, ICE);
  });
  // Pflanzenregal: vier Etagen unter violettem Licht
  const hydro = (seed: number, foot: boolean): Pix =>
    tile((p) => {
      p.rect(0, 0, TILE, TILE, GRAPH[0]);
      for (let r = 0; r < 3; r++) {
        const y = r * 10 + (foot ? 0 : 1);
        p.rect(0, y, TILE, 1, GROW[3]);
        p.rect(0, y + 1, TILE, 1, GROW[1]);
        p.rect(0, y + 8, TILE, 2, STAHL[3]);
        leaves(p, seed + r, 0, y + 3, TILE, 5, 46, GROW[2]);
      }
      p.rect(0, 0, 1, TILE, STAHL[4]);
      if (foot) p.rect(0, 30, TILE, 2, GRAPH[1]);
    });
  list[T.AC_HYDROW] = hydro(9240, true);
  list[T.AC_HYDROW_UP] = hydro(9244, false);
  const opw = (up: boolean): Pix =>
    tile((p) => {
      const rng = mulberry32(up ? 9249 : 9248);
      for (let y = 0; y < TILE; y++) {
        for (let x = 0; x < TILE; x++) {
          const u = (x + (y & 8 ? 8 : 0)) % 16;
          p.set(x, y, y % 8 === 7 || u === 15 ? FLIES[1] : pick(FLIES, 3 + (y % 8 === 0 || u === 0 ? 0.9 : 0) - (rng() < 0.03 ? 1 : 0)));
        }
      }
      if (!up) p.rect(0, 29, TILE, 3, FLIES[0]);
    });
  list[T.AC_OPW] = opw(false);
  list[T.AC_OPW_UP] = opw(true);
  // Leuchtkasten mit Aufnahmen: Brustkorb, Schädel – und etwas, das kein Mensch ist
  list[T.AC_XRAY] = tile((p) => {
    p.blit(opw(false), 0, 0);
    p.rect(1, 2, 30, 20, STAHL[1]);
    p.rect(2, 3, 28, 18, ICE[1]);
    p.rect(3, 4, 12, 16, emi(0x061018));
    p.rect(17, 4, 12, 16, emi(0x061018));
    for (let k = 0; k < 5; k++) for (let i = 0; i < 5; i++) {
      p.set(8 - i, 7 + k * 2 + (i > 3 ? 1 : 0), ICE[2]);
      p.set(10 + i, 7 + k * 2 + (i > 3 ? 1 : 0), ICE[2]);
    }
    p.rect(9, 5, 1, 13, ICE[2]);
    p.disc(23, 10, 4, 4.6, ICE[1]);
    p.rect(20, 9, 2, 2, emi(0x02060a));
    p.rect(24, 9, 2, 2, emi(0x02060a));
    p.rect(21, 14, 5, 3, ICE[2]);
    p.line(19, 6, 17, 3, ICE[2]);
    p.line(27, 6, 29, 3, ICE[2]);
    for (let x = 21; x < 26; x += 2) p.set(x, 16, emi(0x02060a));
  });

  // ---- Rechenzentrum
  list[T.AC_DARKW] = panel(STAHL, 9250, 0, BLUE, 2);
  list[T.AC_DARKW2] = tile((p) => {
    p.blit(panel(STAHL, 9251, 0, BLUE, 2), 0, 0);
    // Kühlgitter
    p.rect(3, 3, 26, 19, STAHL[0]);
    for (let y = 4; y < 21; y += 3) {
      p.rect(4, y, 24, 1, STAHL[4]);
      p.rect(4, y + 1, 24, 1, STAHL[2]);
    }
    p.rect(26, 23, 2, 1, LIME[2]);
  });
  list[T.AC_DARKW_UP] = panel(STAHL, 9252, 2, BLUE, 2);
  list[T.AC_CABLE] = tile((p) => {
    plain(p, STAHL, 1.4, 9253, 0.06, 0.4);
    const rng = mulberry32(9254);
    const cols = [GRAPH, ramp('#081a38', '#10306a', '#1c4a9c'), ramp('#2a3806', '#506a10', '#7ea01e'), ramp('#3a2004', '#7a480c', '#b87418')];
    for (let k = 0; k < 11; k++) {
      let x = 3 + k * 2.5;
      const R = cols[Math.floor(rng() * 4)];
      for (let y = 0; y < TILE; y++) {
        if (rng() < 0.16) x += rng() < 0.5 ? 1 : -1;
        p.set(x, y, R[2]);
        p.set(x + 1, y, R[0]);
      }
    }
    for (const y of [6, 22]) {
      p.rect(0, y, TILE, 2, STAHL[4]);
      p.rect(0, y + 2, TILE, 1, STAHL[0]);
    }
  });
  // Videowand der Leitwarte: vier Schirme je Kachel
  const video = (seed: number, L: Col[], kinds: number[]): Pix =>
    tile((p) => {
      p.rect(0, 0, TILE, TILE, GRAPH[0]);
      kinds.forEach((k, i) => screen(p, 1 + (i & 1) * 16, 1 + (i >> 1) * 13, 14, 11, k, i === 2 ? AMBR : L, seed + i));
      p.rect(0, 27, TILE, 5, STAHL[1]);
      p.rect(0, 27, TILE, 1, STAHL[3]);
    });
  list[T.AC_VIDEO] = video(9260, ICE, [0, 3, 1, 4]);
  list[T.AC_VIDEO2] = video(9270, ICE, [5, 2, 0, 3]);
  list[T.AC_VIDEO_UP] = tile((p) => {
    p.rect(0, 0, TILE, TILE, GRAPH[0]);
    screen(p, 1, 1, 30, 29, 4, ICE, 9280);
    for (let k = 0; k < 6; k++) p.rect(4 + ((k * 11) % 24), 5 + ((k * 7) % 20), 2, 2, k % 3 ? LIME[2] : AMBR[3]);
  });

  // ---- Reaktor
  const steel = (seed: number, foot: boolean, pipe: boolean): Pix =>
    tile((p) => {
      plain(p, STAHL, 2, seed, 0.1, 0.8);
      bevel(p, 0, 0, TILE, TILE, STAHL[3], STAHL[0]);
      for (let k = 3; k < 30; k += 5) {
        p.set(k, 2, STAHL[5]);
        p.set(k, 29, STAHL[4]);
      }
      p.line(2, 27, 27, 2, STAHL[1]);
      if (pipe) {
        for (const x of [7, 19]) {
          for (let i = 0; i < 6; i++) p.rect(x + i, 0, 1, TILE, pick(STAHL, [1, 3, 5, 4, 2, 0][i]));
          for (const y of [8, 24]) p.rect(x - 1, y, 8, 2, STAHL[1]);
        }
        p.rect(20, 14, 4, 4, LIME[1]);
      }
      if (foot) {
        p.rect(0, 27, TILE, 5, STAHL[0]);
        strip(p, 0, 29, TILE, 1, LIME);
      }
    });
  list[T.AC_STEELW] = steel(9290, true, false);
  list[T.AC_STEELW2] = steel(9291, true, true);
  list[T.AC_STEELW_UP] = steel(9292, false, false);
  list[T.AC_STEELW_TOP] = steel(9293, false, true);
  // Seelenkapsel in der Wand: unten die Beine im Gel, oben der Kopf hinter Glas
  const caps = (up: boolean): Pix =>
    tile((p) => {
      p.blit(steel(up ? 9295 : 9294, false, false), 0, 0);
      p.rect(5, up ? 4 : 0, 22, up ? 28 : 26, STAHL[0]);
      for (let y = up ? 6 : 0; y < (up ? 32 : 24); y++) {
        const r = up && y < 12 ? Math.sqrt(Math.max(0, 1 - ((12 - y) / 7) ** 2)) * 9 : 9;
        for (let x = -r; x < r; x++) p.set(16 + x, y, (x * 3 + y * 5) % 13 < 1 ? LIME[1] : LIME[0]);
      }
      const F = GRAPH;
      if (up) {
        p.disc(16, 13, 3.2, 4, F[1]);
        p.rect(11, 18, 10, 14, F[1]);
        p.rect(9, 19, 2, 13, F[1]);
        p.rect(21, 19, 2, 13, F[1]);
        p.rect(14, 12, 1, 1, LIME[3]);
        p.rect(17, 12, 1, 1, LIME[3]);
        p.line(16, 4, 16, 9, F[3]);
        for (let k = 0; k < 4; k++) p.set(9 + k * 4, 8 + ((k * 7) % 9), LIME[2]);
      } else {
        p.rect(11, 0, 10, 4, F[1]);
        p.rect(11, 4, 4, 18, F[1]);
        p.rect(17, 4, 4, 18, F[1]);
        p.rect(5, 24, 22, 2, STAHL[5]);
        p.rect(0, 26, TILE, 6, STAHL[1]);
        write(p, '7734', 5, 26, LIME[1]);
      }
      p.rect(6, up ? 5 : 0, 1, up ? 27 : 24, STAHL[5]);
      p.rect(25, up ? 5 : 0, 1, up ? 27 : 24, STAHL[3]);
      p.rect(9, up ? 9 : 0, 1, up ? 22 : 22, LIME[2]);
    });
  list[T.AC_CAPS] = caps(false);
  list[T.AC_CAPS_UP] = caps(true);
  // der Reaktormantel: Glas, in dem es brodelt, zwischen Rippen aus Stahl
  const core = (seed: number, foot: boolean): Pix =>
    tile((p) => {
      const n = tileNoise(seed, 4, 4);
      for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) p.set(x, y, LIME[Math.max(0, Math.min(3, Math.round(n(x / TILE, y / TILE) * 4.4 - 0.7)))]);
      for (const x of [0, 28]) {
        p.rect(x, 0, 4, TILE, STAHL[2]);
        p.rect(x, 0, 1, TILE, STAHL[5]);
        p.rect(x + 3, 0, 1, TILE, STAHL[0]);
      }
      p.rect(0, 0, TILE, 2, STAHL[3]);
      if (foot) {
        p.rect(0, 24, TILE, 8, STAHL[1]);
        p.rect(0, 24, TILE, 1, STAHL[5]);
        for (let x = 0; x < TILE; x++) for (let y = 26; y < 31; y++) p.set(x, y, (x + y) % 10 < 5 ? 0xb08a16 : 0x14161a);
      }
    });
  list[T.AC_COREW] = core(9300, true);
  list[T.AC_COREW_UP] = core(9301, false);
  list[T.AC_COREW_CAP] = tile((p) => {
    p.blit(steel(9302, false, true), 0, 0);
    p.rect(0, 26, TILE, 6, STAHL[4]);
    strip(p, 0, 28, TILE, 2, LIME);
  });

  // ---- Schleusen, Schächte, Laibungen
  list[T.AC_SLUICEW] = tile((p) => {
    p.blit(panel(EPOX, 9310, 0, ICE, 2), 0, 0);
    p.rect(12, 0, 8, 25, STAHL[1]);
    strip(p, 15, 0, 2, 25, ICE);
    for (const x of [6, 25]) for (let y = 4; y < 22; y += 6) {
      p.disc(x, y, 1.6, 1.6, STAHL[4]);
      p.set(x, y, STAHL[0]);
    }
  });
  list[T.AC_SLUICEW_UP] = tile((p) => {
    p.blit(panel(EPOX, 9311, 2, ICE, 2), 0, 0);
    p.rect(12, 0, 8, TILE, STAHL[1]);
    strip(p, 15, 0, 2, TILE, ICE);
  });
  list[T.AC_SHAFT] = tile((p) => {
    p.blit(concrete(9312, 2, false, true), 0, 0);
    for (let x = 0; x < TILE; x++) for (let y = 20; y < 24; y++) p.set(x, y, (x + y) % 8 < 4 ? 0x9a7a14 : 0x15171a);
    for (const x of [4, 26]) p.rect(x, 0, 2, TILE, STAHL[4]);
  });
  list[T.AC_JAMB] = tile((p) => {
    plain(p, STAHL, 3, 9313, 0.04, 0.3);
    p.rect(0, 0, 1, TILE, STAHL[5]);
    p.rect(31, 0, 1, TILE, STAHL[1]);
  });
  list[T.AC_SOFFIT] = tile((p) => {
    plain(p, WEISS, 2.4, 9314, 0.02, 0.2);
    p.rect(0, 30, TILE, 2, WEISS[4]);
    p.rect(0, 28, TILE, 1, COOL[1]);
  });
  list[T.AC_LINTEL] = tile((p) => {
    plain(p, STAHL, 2, 9315, 0.04, 0.3);
    p.rect(0, 30, TILE, 2, STAHL[4]);
    p.rect(0, 0, TILE, 1, STAHL[0]);
  });

  // ---- Säulen: rund, weiß, mit einer Lichtfuge; im Reaktor aus Stahl
  const col = (R: Col[], kind: number, L: Col[]): Pix =>
    tile((p) => {
      for (let x = 0; x < TILE; x++) {
        const u = (x - 15.5) / 16;
        const s = Math.sqrt(1 - u * u) * 0.75 - u * 0.45;
        for (let y = 0; y < TILE; y++) p.set(x, y, pick(R, s * 5 + (((x * 5 + y * 3) % 17) === 0 ? 0.4 : 0)));
      }
      strip(p, 15, 0, 2, TILE, L);
      if (kind === 0) {
        p.rect(0, 27, TILE, 5, GRAPH[1]);
        p.rect(0, 27, TILE, 1, GRAPH[4]);
      }
      if (kind === 2) {
        p.rect(0, 0, TILE, 5, GRAPH[1]);
        p.rect(0, 5, TILE, 1, L[2]);
      }
    });
  list[T.AC_COL] = col(WEISS, 0, COOL);
  list[T.AC_COL_UP] = col(WEISS, 1, COOL);
  list[T.AC_COL_TOP] = col(WEISS, 2, COOL);
  list[T.AC_DCOL] = col(STAHL, 0, LIME);
  list[T.AC_DCOL_UP] = col(STAHL, 1, LIME);
}

// ---------------------------------------------------------------- Decken

function ceilings(list: Pix[]): void {
  const white = (seed: number): Pix =>
    tile((p) => {
      plain(p, WEISS, 2.6, seed, 0.02, 0.2);
      p.rect(0, 0, TILE, 1, WEISS[1]);
      p.rect(0, 0, 1, TILE, WEISS[1]);
    });
  list[T.AC_CEIL] = white(9401);
  list[T.AC_CEIL_LAMP] = tile((p) => {
    p.blit(white(9402), 0, 0);
    p.disc(16, 16, 7, 7, GRAPH[2]);
    p.disc(16, 16, 5.6, 5.6, COOL[2]);
    p.disc(16, 16, 3.5, 3.5, COOL[3]);
  });
  list[T.AC_CEIL_LINE_X] = tile((p) => {
    p.blit(white(9403), 0, 0);
    p.rect(0, 12, TILE, 8, GRAPH[2]);
    p.rect(0, 14, TILE, 4, COOL[2]);
  });
  list[T.AC_CEIL_LINE_Z] = tile((p) => {
    p.blit(white(9404), 0, 0);
    p.rect(12, 0, 8, TILE, GRAPH[2]);
    p.rect(14, 0, 4, TILE, COOL[2]);
  });
  // Oberlicht: Nachthimmel, Regen auf der Scheibe, schlanke Sprossen
  const sky = (seed: number): Pix =>
    tile((p) => {
      const n = tileNoise(seed, 3, 3);
      const rng = mulberry32(seed);
      for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) p.set(x, y, NIGHT[Math.max(0, Math.min(4, Math.round(n(x / TILE, y / TILE) * 4)))]);
      for (let k = 0; k < 22; k++) p.set(rng() * TILE, rng() * TILE, NIGHT[4]);
      p.rect(0, 0, TILE, 2, STAHL[3]);
      p.rect(0, 0, 2, TILE, STAHL[3]);
      p.rect(0, 1, TILE, 1, STAHL[1]);
      p.line(2, 31, 31, 2, STAHL[2]);
    });
  list[T.AC_SKY] = sky(9405);
  list[T.AC_SKY2] = sky(9406);
  // offene Decke: schwarz gespritzt, Kanäle, Kabelbahnen
  const openc = (seed: number, duct: boolean, lamp = false): Pix =>
    tile((p) => {
      plain(p, GRAPH, 1, seed, 0.1, 0.6);
      for (let y = 4; y < TILE; y += 14) {
        p.rect(0, y, TILE, 2, GRAPH[3]);
        p.rect(0, y + 2, TILE, 1, GRAPH[0]);
      }
      if (duct) {
        for (let i = 0; i < 12; i++) p.rect(10 + i, 0, 1, TILE, pick(STAHL, [1, 2, 3, 4, 5, 5, 4, 4, 3, 2, 1, 0][i]));
        for (const y of [2, 18]) p.rect(10, y, 12, 2, STAHL[2]);
      }
      if (lamp) {
        p.rect(0, 13, TILE, 6, GRAPH[0]);
        p.rect(1, 14, 30, 4, COOL[1]);
        p.rect(1, 15, 30, 2, COOL[3]);
      }
    });
  list[T.AC_CEIL_OPEN] = openc(9407, false);
  list[T.AC_CEIL_OPEN2] = openc(9408, true);
  list[T.AC_CEIL_OPEN_LAMP] = openc(9409, false, true);
  const lab = (lamp: boolean): Pix =>
    tile((p) => {
      plain(p, EPOX, 2.8, lamp ? 9411 : 9410, 0.02, 0.2);
      bevel(p, 0, 0, TILE, TILE, EPOX[4], EPOX[1]);
      if (lamp) {
        p.rect(3, 3, 26, 26, COOL[1]);
        p.rect(4, 4, 24, 24, COOL[3]);
      }
    });
  list[T.AC_CEIL_LAB] = lab(false);
  list[T.AC_CEIL_LAB_LAMP] = lab(true);
  list[T.AC_CEIL_DARK] = openc(9412, true);
  list[T.AC_CEIL_DARK_LED] = tile((p) => {
    p.blit(openc(9413, false), 0, 0);
    p.rect(0, 13, TILE, 6, STAHL[1]);
    strip(p, 0, 15, TILE, 2, BLUE);
  });
  list[T.AC_CEIL_STEEL] = tile((p) => {
    plain(p, STAHL, 1.4, 9414, 0.08, 0.6);
    for (const y of [3, 19]) {
      p.rect(0, y, TILE, 5, STAHL[2]);
      p.rect(0, y, TILE, 1, STAHL[4]);
      p.rect(0, y + 4, TILE, 1, STAHL[0]);
    }
    for (let x = 2; x < TILE; x += 6) p.set(x, 5, STAHL[5]);
  });
  const oakc = (lamp: boolean): Pix =>
    tile((p) => {
      p.blit(slats(lamp ? 9416 : 9415, false), 0, 0);
      if (lamp) {
        p.disc(16, 16, 4.6, 4.6, GRAPH[1]);
        p.disc(16, 16, 3, 3, WARM[3]);
      }
    });
  list[T.AC_CEIL_OAK] = oakc(false);
  list[T.AC_CEIL_OAK_LAMP] = oakc(true);
  list[T.AC_CEIL_GROW] = tile((p) => {
    p.blit(openc(9417, false), 0, 0);
    for (const y of [6, 22]) {
      p.rect(0, y - 2, TILE, 7, STAHL[1]);
      p.rect(0, y, TILE, 3, GROW[1]);
      for (let x = 1; x < TILE; x += 4) p.rect(x, y, 2, 3, x % 8 === 1 ? GROW[3] : GROW[2]);
    }
  });
}

// ---------------------------------------------------------------- Möbel

/** Seite eines halbhohen Möbels: gezeichnet wird ab Zeile 16 */
const low = (paint: (p: Pix) => void): Pix =>
  tile((p) => {
    p.rect(0, 0, TILE, TILE, GRAPH[1]);
    paint(p);
    p.rect(0, 31, TILE, 1, INK);
  });

function furniture(list: Pix[]): void {
  list[T.AC_DESK] = low((p) => {
    p.rect(0, 16, TILE, 16, GRAPH[0]);
    p.rect(0, 16, TILE, 3, WEISS[4]);
    p.rect(0, 18, TILE, 1, WEISS[1]);
    for (const x of [2, 27]) p.rect(x, 19, 3, 12, STAHL[4]);
    p.rect(12, 20, 9, 11, WEISS[2]);
    bevel(p, 12, 20, 9, 11, WEISS[4], WEISS[1]);
    for (const y of [23, 27]) p.rect(14, y, 5, 1, WEISS[0]);
  });
  const desk = (seed: number, kind: number): Pix =>
    tile((p) => {
      plain(p, WEISS, 3.6, seed, 0.02, 0.15);
      bevel(p, 0, 0, TILE, TILE, WEISS[5], WEISS[1]);
      if (kind === 0) {
        p.rect(5, 18, 17, 6, GRAPH[2]);
        for (let y = 19; y < 23; y += 2) for (let x = 6; x < 21; x += 2) p.set(x, y, GRAPH[4]);
        p.rect(25, 19, 3, 5, GRAPH[3]);
      } else if (kind === 1) {
        p.rect(4, 5, 11, 14, 0xd0d4d2);
        for (let y = 7; y < 17; y += 2) p.rect(6, y, 7, 1, WEISS[1]);
        p.rect(18, 12, 9, 12, 0xc2c6c8);
        p.rect(20, 14, 5, 4, GRAPH[3]);
        p.disc(25, 6, 2.6, 2.6, GRAPH[1]);
        p.disc(25, 6, 1.6, 1.6, 0x3a2010);
      } else {
        // umgestürzter Becher, und eine Hand, die darin gewischt hat
        const rng = mulberry32(seed + 2);
        for (let k = 0; k < 120; k++) p.set(12 + rng() * 14 + rng() * 5, 8 + rng() * 10 + rng() * 6, RUBY[Math.floor(rng() * 3)]);
        for (let k = 0; k < 4; k++) p.line(12 + k * 3, 16, 9 + k * 3, 27, RUBY[1]);
        p.rect(4, 4, 9, 5, GRAPH[2]);
      }
    });
  list[T.AC_DESK_TOP] = desk(9501, 0);
  list[T.AC_DESK_TOP2] = desk(9502, 1);
  list[T.AC_DESK_TOP3] = desk(9503, 2);
  list[T.AC_COUNTER] = low((p) => {
    plain(p, WEISS, 3.4, 9504, 0.02, 0.2, 0, 16, TILE, 16);
    p.rect(0, 16, TILE, 1, WEISS[5]);
    p.rect(0, 20, TILE, 4, GRAPH[0]);
    strip(p, 0, 21, TILE, 2, LIME);
    p.rect(0, 28, TILE, 3, GRAPH[1]);
    p.rect(0, 24, 1, 5, WEISS[1]);
  });
  list[T.AC_COUNTER_TOP] = tile((p) => {
    plain(p, GRAPH, 2, 9505, 0.04, 0.4);
    bevel(p, 0, 0, TILE, TILE, GRAPH[5], GRAPH[0]);
    p.line(4, 26, 26, 4, GRAPH[3]);
  });
  // Hecke im Trog: einen ganzen Schritt hoch, also Deckung
  list[T.AC_HEDGE] = tile((p) => {
    p.rect(0, 0, TILE, TILE, MOOS[0]);
    leaves(p, 9506, 0, 0, TILE, 24, 260);
    p.rect(0, 22, TILE, 10, WEISS[2]);
    p.rect(0, 22, TILE, 1, WEISS[4]);
    p.rect(0, 29, TILE, 3, GRAPH[1]);
    for (let k = 0; k < 8; k++) p.rect(1 + k * 4, 20 + (k % 3), 2, 3, MOOS[3 + (k % 2)]);
  });
  list[T.AC_HEDGE_TOP] = tile((p) => {
    p.rect(0, 0, TILE, TILE, MOOS[1]);
    leaves(p, 9507, 0, 0, TILE, TILE, 330);
  });
  list[T.AC_PLANTER] = low((p) => {
    plain(p, BETON, 3.4, 9508, 0.08, 0.5, 0, 16, TILE, 16);
    p.rect(0, 16, TILE, 2, BETON[5]);
    p.rect(0, 28, TILE, 1, ICE[1]);
    p.rect(0, 29, TILE, 2, GRAPH[0]);
    for (let k = 0; k < 6; k++) p.rect(2 + k * 5, 16, 2, 2 + ((k * 3) % 4), MOOS[3 + (k % 3)]);
  });
  const soil = (seed: number, dense: number): Pix =>
    tile((p) => {
      plain(p, SOIL, 1.4, seed, 0.25, 0.7);
      leaves(p, seed + 1, 0, 0, TILE, TILE, dense);
      const rng = mulberry32(seed + 2);
      for (let k = 0; k < 5; k++) p.rect(rng() * 30, rng() * 30, 2, 1, BETON[3]);
    });
  list[T.AC_SOIL] = soil(9509, 90);
  list[T.AC_SOIL2] = soil(9512, 170);
  list[T.AC_BASIN] = low((p) => {
    plain(p, GRAPH, 2.6, 9515, 0.05, 0.4, 0, 16, TILE, 16);
    p.rect(0, 16, TILE, 1, GRAPH[5]);
    strip(p, 0, 20, TILE, 1, ICE);
    p.rect(16, 21, 1, 10, GRAPH[0]);
  });
  list[T.AC_SOFA] = low((p) => {
    plain(p, FILZ, 3, 9516, 0.1, 0.4, 0, 16, TILE, 13);
    p.rect(0, 16, TILE, 1, FILZ[4]);
    p.rect(15, 17, 1, 12, FILZ[1]);
    p.rect(0, 24, TILE, 1, FILZ[1]);
    p.rect(0, 29, TILE, 2, STAHL[1]);
    for (const x of [3, 27]) p.rect(x, 29, 2, 2, STAHL[5]);
  });
  list[T.AC_SOFA_TOP] = tile((p) => {
    plain(p, FILZ, 3, 9517, 0.1, 0.4);
    bevel(p, 0, 0, TILE, TILE, FILZ[4], FILZ[1]);
    p.rect(0, 15, TILE, 1, FILZ[1]);
    p.rect(15, 0, 1, TILE, FILZ[1]);
  });
  // Stellwand aus Filz: ein Schritt hoch
  list[T.AC_PART] = tile((p) => {
    const rng = mulberry32(9518);
    for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) p.set(x, y, pick(FILZ, 2.4 + (x % 4 === 0 ? -0.8 : 0) + (rng() < 0.15 ? 0.7 : 0)));
    p.rect(0, 0, TILE, 2, STAHL[4]);
    p.rect(0, 29, TILE, 3, STAHL[1]);
    p.rect(5, 6, 6, 7, 0xc8ccc8);
    p.rect(13, 7, 4, 4, 0xc0b040);
    p.rect(19, 5, 8, 6, GRAPH[1]);
    screen(p, 20, 6, 6, 4, 2, ICE, 9519);
  });
  list[T.AC_PART_TOP] = tile((p) => {
    plain(p, STAHL, 4, 9520, 0.04, 0.2);
    bevel(p, 0, 0, TILE, TILE, STAHL[6], STAHL[2]);
  });
  list[T.AC_LOCKER] = tile((p) => {
    plain(p, WEISS, 2.6, 9521, 0.03, 0.2);
    for (let x = 0; x < TILE; x += 16) {
      for (let y = 0; y < 30; y += 15) {
        bevel(p, x, y, 16, 15, WEISS[4], WEISS[0]);
        p.rect(x + 12, y + 6, 2, 2, y ? LIME[2] : AMBR[2]);
        p.rect(x + 3, y + 3, 6, 3, WEISS[4]);
      }
    }
    p.rect(0, 30, TILE, 2, GRAPH[0]);
  });
  list[T.AC_ISLAND] = low((p) => {
    for (let x = 0; x < TILE; x++) for (let y = 16; y < 31; y++) p.set(x, y, x % 4 === 3 ? GRAPH[0] : pick(OAK, 3 + ((x * 7) % 5) * 0.2 - (x % 4 === 2 ? 1 : 0)));
    p.rect(0, 16, TILE, 3, WEISS[4]);
    p.rect(0, 19, TILE, 1, WARM[1]);
  });
  list[T.AC_ISLAND_TOP] = tile((p) => {
    plain(p, WEISS, 4, 9522, 0.02, 0.3);
    bevel(p, 0, 0, TILE, TILE, WEISS[5], WEISS[2]);
    p.disc(8, 9, 3, 3, GRAPH[2]);
    p.disc(8, 9, 2, 2, 0x4a2a14);
    p.disc(22, 21, 5, 5, WEISS[2]);
    p.ball(21, 20, 2.6, 2.6, ramp('#3a5a10', '#6a9a1c', '#a6d040'));
    p.ball(24, 22, 2.2, 2.2, ramp('#7a3a08', '#c46a14', '#f0a040'));
  });
  list[T.AC_COFFEE] = tile((p) => {
    p.rect(0, 0, TILE, TILE, GRAPH[2]);
    bevel(p, 0, 0, TILE, TILE, GRAPH[5], GRAPH[0]);
    screen(p, 4, 4, 14, 9, 2, WARM, 9523);
    p.rect(20, 5, 8, 7, STAHL[3]);
    for (let k = 0; k < 3; k++) p.rect(21, 6 + k * 2, 6, 1, WARM[k]);
    p.rect(6, 16, 20, 9, GRAPH[0]);
    p.rect(14, 16, 4, 3, STAHL[5]);
    p.rect(13, 21, 6, 4, WEISS[4]);
    p.rect(6, 25, 20, 1, STAHL[4]);
  });
  // Serverschränke: Einschübe, Dioden in Reihen; bei einem steht die Tür offen
  const rack = (seed: number, L: Col[], open: boolean): Pix =>
    tile((p) => {
      const rng = mulberry32(seed);
      p.rect(0, 0, TILE, TILE, GRAPH[0]);
      bevel(p, 0, 0, TILE, TILE, STAHL[4], STAHL[1]);
      for (let y = 2; y < 29; y += 3) {
        p.rect(2, y, 28, 2, STAHL[y % 2 ? 1 : 2]);
        p.rect(2, y, 28, 1, STAHL[3]);
        for (let x = 4; x < 28; x += 2) {
          const r = rng();
          if (r < 0.42) p.set(x, y + 1, r < 0.05 ? AMBR[2] : r < 0.2 ? L[2] : L[1]);
        }
        if (rng() < 0.3) p.rect(22, y, 7, 2, L[0]);
      }
      if (open) {
        for (let k = 0; k < 9; k++) {
          let x = 6 + rng() * 20,
            y = 4 + rng() * 6;
          const c = [0x1c4a9c, 0x7ea01e, 0xb87418, 0x50606c][k % 4];
          for (let i = 0; i < 20; i++) p.set((x += rng() - 0.5), (y += 1), c);
        }
      }
      p.rect(0, 30, TILE, 2, GRAPH[0]);
    });
  list[T.AC_RACK] = rack(9530, BLUE, false);
  list[T.AC_RACK2] = rack(9531, ICE, false);
  list[T.AC_RACK3] = rack(9532, LIME, true);
  list[T.AC_RACK_SIDE] = tile((p) => {
    plain(p, STAHL, 1.6, 9533, 0.04, 0.3);
    bevel(p, 0, 0, TILE, TILE, STAHL[4], STAHL[0]);
    mark(p, 16, 13, 6, BLUE[1]);
    p.rect(3, 27, 26, 1, BLUE[2]);
  });
  list[T.AC_RACK_TOP] = tile((p) => {
    plain(p, STAHL, 1.4, 9534, 0.06, 0.4);
    bevel(p, 0, 0, TILE, TILE, STAHL[3], STAHL[0]);
    p.disc(16, 16, 9, 9, GRAPH[0]);
    for (let a = 0; a < 6; a++) p.line(16, 16, 16 + Math.cos(a) * 8, 16 + Math.sin(a) * 8, STAHL[3]);
  });
  list[T.AC_BENCH] = low((p) => {
    plain(p, EPOX, 3.4, 9540, 0.02, 0.2, 0, 16, TILE, 16);
    p.rect(0, 16, TILE, 2, STAHL[5]);
    for (const x of [1, 17]) {
      bevel(p, x, 19, 14, 9, EPOX[5], EPOX[1]);
      p.rect(x + 4, 21, 6, 1, EPOX[0]);
    }
    p.rect(0, 29, TILE, 2, GRAPH[1]);
  });
  const bench = (seed: number, kind: number): Pix =>
    tile((p) => {
      plain(p, STAHL, 5, seed, 0.04, 0.3);
      bevel(p, 0, 0, TILE, TILE, STAHL[6], STAHL[2]);
      const rng = mulberry32(seed);
      if (kind === 0) {
        for (let k = 0; k < 6; k++) {
          const x = 4 + (k % 3) * 9,
            y = 6 + (k > 2 ? 12 : 0);
          p.disc(x + 2, y + 2, 3, 3, EPOX[4]);
          p.disc(x + 2, y + 2, 2, 2, [LIME[1], 0x7a4a5a, ICE[1], 0xa08850, LIME[0], 0x5a2a34][k]);
        }
      } else if (kind === 1) {
        p.rect(4, 6, 24, 8, GRAPH[2]);
        for (let x = 6; x < 27; x += 3) p.rect(x, 7, 2, 5, [LIME[2], EPOX[4], AMBR[2], ICE[2]][Math.floor(rng() * 4)]);
        p.rect(5, 19, 12, 9, GRAPH[1]);
        screen(p, 6, 20, 10, 7, 0, ICE, seed);
        p.line(21, 18, 27, 28, STAHL[6]);
      } else {
        // Sektion: eine Schale, ein Skalpell – und was herausgenommen wurde
        p.rect(4, 5, 24, 17, STAHL[3]);
        p.rect(5, 6, 22, 15, STAHL[4]);
        p.ball(13, 13, 5, 4, ramp('#2a0a10', '#4c141c', '#75262e', '#a0484a'));
        p.ball(21, 15, 2.6, 3.4, ramp('#24101c', '#442238', '#6e3c5c'));
        for (let k = 0; k < 40; k++) p.set(5 + rng() * 22, 6 + rng() * 15, RUBY[Math.floor(rng() * 3)]);
        p.rect(6, 25, 13, 1, STAHL[6]);
        p.rect(19, 25, 5, 1, GRAPH[1]);
      }
    });
  list[T.AC_BENCH_TOP] = bench(9541, 0);
  list[T.AC_BENCH_TOP2] = bench(9542, 1);
  list[T.AC_BENCH_TOP3] = bench(9543, 2);
  const freezer = (seed: number, body: boolean): Pix =>
    tile((p) => {
      plain(p, EPOX, 3, seed, 0.03, 0.2);
      bevel(p, 0, 0, TILE, TILE, EPOX[5], EPOX[0]);
      p.rect(4, 3, 24, 22, GRAPH[0]);
      for (let y = 4; y < 24; y++) for (let x = 5; x < 27; x++) p.set(x, y, (x * 3 + y * 7) % 19 < 3 ? ICE[1] : ICE[0]);
      if (body) {
        // hinter dem Reif ein Gesicht
        p.disc(16, 12, 5, 6, 0x5c7078);
        p.rect(13, 11, 2, 2, INK);
        p.rect(18, 11, 2, 2, INK);
        p.rect(14, 16, 4, 1, INK);
        p.rect(9, 19, 14, 5, 0x46565e);
      } else for (let k = 0; k < 12; k++) p.rect(6 + (k % 6) * 3.4, 6 + (k > 5 ? 9 : 0), 2, 6, k % 5 === 2 ? LIME[1] : ICE[2]);
      p.rect(28, 9, 1, 9, STAHL[6]);
      p.rect(6, 27, 9, 2, ICE[2]);
      p.rect(0, 30, TILE, 2, GRAPH[1]);
    });
  list[T.AC_FREEZER] = freezer(9550, false);
  list[T.AC_FREEZER2] = freezer(9551, true);
  list[T.AC_OPT] = low((p) => {
    p.rect(0, 16, TILE, 16, GRAPH[0]);
    p.rect(0, 16, TILE, 4, STAHL[5]);
    p.rect(0, 19, TILE, 1, STAHL[2]);
    p.rect(11, 20, 10, 9, STAHL[3]);
    p.rect(6, 28, 20, 3, STAHL[4]);
    for (const x of [4, 9, 26]) p.rect(x, 20, 1, 3 + (x % 5), RUBY[2]);
  });
  // der Tisch, darauf ein Leib unter grünem Tuch, offen in der Mitte
  list[T.AC_OPT_TOP] = tile((p) => {
    plain(p, STAHL, 5, 9552, 0.04, 0.2);
    p.rect(0, 5, TILE, 22, 0x1f4a42);
    for (let k = 0; k < 6; k++) p.line(k * 6, 5, k * 6 + 4, 26, 0x2c6256);
    p.disc(16, 16, 7, 6, RUBY[1]);
    p.disc(16, 16, 5, 4, RUBY[2]);
    for (let k = 0; k < 4; k++) p.rect(11 + k * 3, 12, 1, 9, 0xb8aa90);
    for (const [x, y] of [[8, 9], [24, 9], [8, 23], [24, 23]]) p.rect(x, y, 3, 1, STAHL[6]);
  });
  list[T.AC_HYDRO] = low((p) => {
    plain(p, EPOX, 2.6, 9553, 0.04, 0.3, 0, 16, TILE, 16);
    p.rect(0, 16, TILE, 2, EPOX[4]);
    p.rect(0, 22, TILE, 3, STAHL[2]);
    p.rect(0, 22, TILE, 1, STAHL[5]);
    p.rect(0, 28, TILE, 1, GROW[1]);
    for (let k = 0; k < 7; k++) p.rect(1 + k * 5, 16, 3, 2 + (k % 3), MOOS[4 + (k % 2)]);
  });
  list[T.AC_HYDRO_TOP] = tile((p) => {
    p.rect(0, 0, TILE, TILE, SOIL[0]);
    leaves(p, 9554, 0, 0, TILE, TILE, 200, GROW[2]);
    p.rect(0, 0, TILE, 1, EPOX[4]);
  });
  // im zweiten Beet wächst, was aus dem Labor nebenan kommt
  list[T.AC_HYDRO_TOP2] = tile((p) => {
    p.rect(0, 0, TILE, TILE, SOIL[0]);
    leaves(p, 9555, 0, 0, TILE, TILE, 120);
    const F = ramp('#4a2428', '#8a5450', '#c09080', '#e0c0ac');
    for (const [x, y] of [[8, 9], [22, 14], [12, 24]]) {
      p.ball(x, y, 4, 3, F);
      for (let k = -1; k < 3; k++) p.capsule(x + k * 2, y - 2, x + k * 2.6, y - 6, 1, 0.8, F);
    }
  });
  list[T.AC_UPS] = tile((p) => {
    plain(p, STAHL, 2.4, 9556, 0.04, 0.3);
    bevel(p, 0, 0, TILE, TILE, STAHL[5], STAHL[0]);
    screen(p, 4, 4, 12, 8, 1, AMBR, 9557);
    p.rect(20, 4, 7, 8, STAHL[1]);
    p.rect(21, 5, 2, 2, LIME[2]);
    p.rect(24, 5, 2, 2, AMBR[1]);
    p.tri(8, 27, 14, 17, 20, 27, 0xb08a16);
    p.rect(13, 20, 2, 4, INK);
    p.rect(13, 25, 2, 1, INK);
    for (let y = 16; y < 28; y += 2) p.rect(23, y, 6, 1, STAHL[0]);
  });
  list[T.AC_CONSOLE] = low((p) => {
    plain(p, STAHL, 2.4, 9558, 0.04, 0.3, 0, 16, TILE, 16);
    p.rect(0, 16, TILE, 1, STAHL[6]);
    screen(p, 3, 18, 12, 7, 0, ICE, 9559);
    screen(p, 17, 18, 12, 7, 1, ICE, 9560);
    p.rect(0, 28, TILE, 1, ICE[1]);
  });
  list[T.AC_CONSOLE_TOP] = tile((p) => {
    plain(p, STAHL, 2.6, 9561, 0.04, 0.3);
    bevel(p, 0, 0, TILE, TILE, STAHL[5], STAHL[0]);
    const rng = mulberry32(9562);
    for (let y = 5; y < 15; y += 3) for (let x = 4; x < 28; x += 3) p.rect(x, y, 2, 2, rng() < 0.2 ? [LIME[2], AMBR[2], ICE[2]][Math.floor(rng() * 3)] : STAHL[4]);
    screen(p, 4, 18, 24, 10, 0, ICE, 9563);
  });
  // Kisten des Konzerns: schwarz, mit dem Zeichen – was darin ist, steht nicht drauf
  list[T.AC_CRATE] = low((p) => {
    plain(p, GRAPH, 2.4, 9564, 0.06, 0.4, 0, 16, TILE, 16);
    bevel(p, 0, 16, TILE, 15, GRAPH[5], GRAPH[0]);
    p.rect(0, 22, TILE, 1, GRAPH[0]);
    p.rect(4, 20, 4, 5, STAHL[5]);
    p.rect(24, 20, 4, 5, STAHL[5]);
    p.rect(12, 24, 8, 3, LIME[1]);
  });
  list[T.AC_CRATE_TOP] = tile((p) => {
    plain(p, GRAPH, 2.4, 9565, 0.06, 0.4);
    bevel(p, 0, 0, TILE, TILE, GRAPH[5], GRAPH[0]);
    mark(p, 16, 16, 9, LIME[1]);
  });
  list[T.AC_PIPES] = low((p) => {
    p.rect(0, 16, TILE, 16, STAHL[0]);
    for (const y of [16, 23]) for (let i = 0; i < 7; i++) p.rect(0, y + i, TILE, 1, pick(STAHL, [2, 4, 5, 4, 3, 2, 1][i]));
    for (const x of [6, 22]) p.rect(x, 16, 3, 15, STAHL[1]);
    p.rect(12, 26, 6, 1, LIME[2]);
  });
  list[T.AC_PIPES_TOP] = tile((p) => {
    for (const y of [0, 16]) for (let i = 0; i < 16; i++) p.rect(0, y + i, TILE, 1, pick(STAHL, 1 + Math.sin((i / 15) * Math.PI) * 4));
    for (const x of [6, 22]) p.rect(x, 0, 3, TILE, STAHL[1]);
  });
  // Medienstele: ein ganzer Schritt und mehr, auf allen Seiten ein Schirm
  const stele = (seed: number, face: number): Pix =>
    tile((p) => {
      p.rect(0, 0, TILE, TILE, GRAPH[0]);
      bevel(p, 0, 0, TILE, TILE, GRAPH[4], GRAPH[0]);
      for (let y = 2; y < 27; y++) for (let x = 3; x < 29; x++) p.set(x, y, emi(face ? 0x0a1c10 : 0x0a1a22));
      if (face) {
        // das Werbegesicht: ein Lächeln, etwas zu breit
        p.disc(16, 13, 8, 10, emi(0x6c8c74));
        p.rect(11, 10, 3, 2, emi(0x061008));
        p.rect(18, 10, 3, 2, emi(0x061008));
        for (let x = -5; x <= 5; x++) {
          p.rect(16 + x, 17 + Math.round(-(x * x) / 14), 1, 3, x & 1 ? LIME[3] : LIME[2]);
        }
        p.rect(5, 24, 22, 1, LIME[1]);
      } else {
        mark(p, 16, 11, 7, LIME[2]);
        write(p, 'ACHE', 5, 19, ICE[2]);
        const rng = mulberry32(seed);
        for (let k = 0; k < 9; k++) p.set(4 + rng() * 24, 3 + rng() * 23, ICE[1]);
      }
      p.rect(0, 28, TILE, 4, GRAPH[1]);
    });
  list[T.AC_STELE] = stele(9566, 0);
  list[T.AC_STELE2] = stele(9567, 1);
  list[T.AC_TURN] = low((p) => {
    plain(p, STAHL, 4, 9568, 0.03, 0.2, 0, 16, TILE, 16);
    p.rect(0, 16, TILE, 1, STAHL[6]);
    p.rect(0, 20, TILE, 2, LIME[2]);
    p.rect(0, 29, TILE, 2, STAHL[1]);
  });
  list[T.AC_TURN_TOP] = tile((p) => {
    plain(p, GRAPH, 2, 9569, 0.03, 0.2);
    bevel(p, 0, 0, TILE, TILE, STAHL[5], STAHL[1]);
    p.rect(8, 8, 16, 16, LIME[0]);
    mark(p, 16, 16, 6, LIME[2]);
  });
  list[T.AC_SILL] = tile((p) => {
    plain(p, STAHL, 4, 9570, 0.03, 0.2);
    p.rect(0, 0, TILE, 1, STAHL[6]);
    p.rect(0, 16, TILE, 1, STAHL[6]);
  });
  list[T.AC_TABLE] = low((p) => {
    p.rect(0, 16, TILE, 16, GRAPH[0]);
    p.rect(0, 16, TILE, 3, OAK[4]);
    p.rect(0, 18, TILE, 1, OAK[1]);
    p.rect(13, 19, 6, 11, STAHL[3]);
    p.rect(8, 29, 16, 2, STAHL[4]);
  });
  list[T.AC_TABLE_TOP] = tile((p) => {
    const rng = mulberry32(9571);
    for (let y = 0; y < TILE; y++) {
      let c = 3 + rng();
      for (let x = 0; x < TILE; x++) {
        if (rng() < 0.1) c = 3 + rng() * 1.6;
        p.set(x, y, pick(OAK, c));
      }
    }
    bevel(p, 0, 0, TILE, TILE, OAK[5], OAK[1]);
    p.rect(5, 6, 9, 7, 0xb8bebc);
    p.disc(23, 21, 2.6, 2.6, GRAPH[2]);
    p.rect(17, 7, 9, 6, GRAPH[1]);
    screen(p, 18, 8, 7, 4, 1, ICE, 9572);
  });
  // die schwarzen Wagen auf dem Vorplatz
  list[T.AC_CAR] = low((p) => {
    plain(p, GRAPH, 2, 9573, 0.03, 0.3, 0, 16, TILE, 16);
    p.rect(0, 16, TILE, 1, GRAPH[5]);
    p.rect(0, 21, TILE, 1, GRAPH[4]);
    p.disc(16, 28, 6, 6, INK);
    p.disc(16, 28, 3, 3, STAHL[4]);
    p.rect(0, 30, TILE, 2, INK);
  });
  list[T.AC_CAR_TOP] = tile((p) => {
    plain(p, GRAPH, 1.6, 9574, 0.03, 0.3);
    p.rect(3, 0, 1, TILE, GRAPH[4]);
    p.rect(28, 0, 1, TILE, GRAPH[4]);
  });
  list[T.AC_CAR_WIN] = tile((p) => {
    plain(p, GRAPH, 2, 9575, 0.03, 0.3);
    p.rect(0, 3, TILE, 11, GLASS[1]);
    p.line(4, 13, 12, 4, GLASS[4]);
    p.line(6, 13, 14, 4, GLASS[3]);
    p.rect(0, 2, TILE, 1, GRAPH[5]);
    p.rect(0, 21, TILE, 1, GRAPH[4]);
    p.disc(16, 28, 6, 6, INK);
    p.disc(16, 28, 3, 3, STAHL[4]);
  });
  list[T.AC_CAR_WIN_TOP] = tile((p) => {
    plain(p, GRAPH, 2, 9576, 0.02, 0.3);
    mark(p, 16, 16, 9, GRAPH[4]);
  });
  list[T.AC_CAR_END] = low((p) => {
    plain(p, GRAPH, 2, 9577, 0.03, 0.3, 0, 16, TILE, 16);
    p.rect(0, 16, TILE, 1, GRAPH[5]);
    p.rect(1, 20, 9, 2, COOL[2]);
    p.rect(22, 20, 9, 2, COOL[2]);
    p.rect(11, 24, 10, 4, INK);
    p.rect(0, 29, TILE, 3, INK);
  });
}

export function acheronTiles(list: Pix[]): void {
  floors(list);
  walls(list);
  ceilings(list);
  furniture(list);
}
