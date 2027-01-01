// Wie die Räume des Corvin Tower aussehen: Wände, Böden, Decken, dazu Leuchten und Möbel. Gebaut wird damit in bau.ts.
import { T } from '../../art/tiles/ids';
import type { Theme } from '../../gfx/renderer';
import type { Leuchtart, Moebel, Stil } from './bau';

/** Würfel je Ort: 0..1, immer derselbe */
export const am = (x: number, z: number, n = 0): number => {
  const s = Math.sin(x * 127.1 + z * 311.7 + n * 74.7) * 43758.5453;
  return s - Math.floor(s);
};
/** Wand aus Fuß und Fortsetzung, ab und zu etwas anderes am Fuß */
const wand =
  (fuss: number, mitte: number, selten: [number, number][] = [], krone?: [number, number]) =>
  (k: number, x: number, z: number, dx: number, dz: number): number => {
    if (krone && k === krone[0]) return krone[1];
    if (k > 0) return mitte;
    let r = am(x + dx * 0.3, z + dz * 0.3);
    for (const [tile, p] of selten) if ((r -= p) < 0) return tile;
    return fuss;
  };

const schach = (x: number, z: number): number => ((Math.floor(x / 2) + Math.floor(z / 2)) & 1 ? T.BU_MARMOR_D : am(x, z, 3) < 0.02 ? T.BU_MARMOR_BLUT : T.BU_MARMOR);

// ---------------------------------------------------------------- Lobby
export const LOBBY: Stil = { h: 5, boden: schach, decke: T.BU_DECKE_D, wand: wand(T.BU_STEIN0, T.BU_STEIN1, [], [2, T.BU_STEIN2]) };
export const LOBBY_NEBEN: Stil = { h: 2.75, boden: T.BU_GRANIT, decke: (x, z) => (am(x, z) < 0.06 ? T.BU_DECKE_LOCH : T.BU_DECKE), wand: wand(T.BU_PUTZ0, T.BU_PUTZ1, [[T.BU_PUTZ_BLUT, 0.1]]) };
export const KABINE: Stil = { h: 2.5, boden: T.BU_KABINE, decke: T.BU_DECKE_D, wand: (k) => (k === 1 ? T.BU_KABINE_W1 : T.BU_KABINE_W0) };

// ---------------------------------------------------------------- Büro
const teppich = (x: number, z: number): number => (am(x, z) < 0.025 ? T.BU_TEPPICH_BLUT : am(x, z, 1) < 0.16 ? T.BU_TEPPICH2 : T.BU_TEPPICH);
const platten = (x: number, z: number): number => (am(x, z) < 0.05 ? T.BU_DECKE_LOCH : am(x, z, 2) < 0.14 ? T.BU_DECKE2 : T.BU_DECKE);
export const BUERO: Stil = { h: 2.75, boden: teppich, decke: platten, wand: wand(T.BU_PUTZ0, T.BU_PUTZ1, [[T.BU_PUTZ_BLUT, 0.05]]) };
export const BUERO_TEAL: Stil = { h: 2.75, boden: teppich, decke: platten, wand: wand(T.BU_TEAL0, T.BU_TEAL1) };
export const BUERO_GLAS: Stil = { h: 2.75, boden: teppich, decke: platten, wand: wand(T.BU_GLAS0, T.BU_GLAS1) };
export const BUERO_DUNKEL: Stil = { h: 2.75, boden: teppich, decke: platten, wand: wand(T.BU_PUTZ0, T.BU_PUTZ1, [[T.BU_PUTZ_BLUT, 0.12]]), dark: true };
export const GROSSRAUM: Stil = { h: 3.5, boden: teppich, decke: platten, wand: wand(T.BU_PUTZ0, T.BU_PUTZ1, [[T.BU_LAMELLE, 0.1], [T.BU_PUTZ_BLUT, 0.05]]) };
export const KUECHE: Stil = { h: 2.75, boden: (x, z) => (am(x, z) < 0.12 ? T.BU_FLIESE2 : T.BU_FLIESE), decke: platten, wand: wand(T.BU_TEAL0, T.BU_TEAL1) };

// ---------------------------------------------------------------- Archiv: die dreizehnte Etage
const gelb = (x: number, z: number): number => (am(x, z) < 0.28 ? T.BU_GELB2 : T.BU_GELB);
const gelbdecke = (x: number, z: number): number => (am(x, z) < 0.05 ? T.BU_DECKE_LOCH : T.BU_DECKE_GELB);
export const GELB: Stil = { h: 2.5, boden: gelb, decke: gelbdecke, wand: wand(T.BU_TAPETE0, T.BU_TAPETE1, [[T.BU_TAPETE2, 0.14]]) };
export const GELB_DUNKEL: Stil = { ...GELB, dark: true };
export const GELB_DUNST: Stil = { ...GELB, mist: 0.4 };
export const ARCHIV: Stil = { h: 3.5, boden: (x, z) => (am(x, z) < 0.3 ? T.BU_BETON_NASS : T.BU_BETON), decke: T.BU_ROHRE, wand: wand(T.BU_BETONW, T.BU_BETONW) };
export const ARCHIV_DUNKEL: Stil = { ...ARCHIV, dark: true };

// ---------------------------------------------------------------- Rechenzentrum
const doppel = (x: number, z: number): number => ((x + z * 2) % 5 === 0 ? T.BU_DOPPEL2 : T.BU_DOPPEL);
export const SERVER: Stil = { h: 3.5, boden: doppel, decke: T.BU_ROHRE, wand: wand(T.BU_METALL0, T.BU_METALL0, [[T.BU_METALL1, 0.25]], [1, T.BU_METALL2]) };
export const SERVER_DUNST: Stil = { ...SERVER, mist: 0.34, mistTint: 1 };
export const TECHNIK: Stil = { h: 2.75, boden: (x, z) => (am(x, z) < 0.35 ? T.BU_BETON_NASS : T.BU_BETON), decke: T.BU_ROHRE, wand: wand(T.BU_METALL0, T.BU_METALL0, [[T.BU_METALL1, 0.3]]) };
export const TECHNIK_DUNKEL: Stil = { ...TECHNIK, dark: true };
export const TECHNIK_DUNST: Stil = { ...TECHNIK, mist: 0.42, mistTint: 1 };
export const KONTROLLE: Stil = { h: 3.5, boden: T.BU_GRANIT, decke: T.BU_DECKE_D, wand: wand(T.BU_METALL0, T.BU_METALL0, [], [1, T.BU_METALL2]) };

// ---------------------------------------------------------------- Chefetage
const laeufer = (x: number, z: number): number => (am(x, z) < 0.02 ? T.BU_TEPPICH_BLUT : T.BU_LAEUFER);
export const CHEF_FLUR: Stil = { h: 2.75, boden: laeufer, decke: (x, z) => ((x + z) % 4 === 0 ? T.BU_SPOT : T.BU_DECKE_D), wand: wand(T.BU_HOLZ0, T.BU_HOLZ1, [], [2, T.BU_HOLZ2]) };
export const CHEF: Stil = { h: 3.5, boden: T.BU_PARKETT, decke: T.BU_DECKE_D, wand: wand(T.BU_HOLZ0, T.BU_HOLZ1, [[T.BU_BUCH0, 0.14]], [2, T.BU_HOLZ2]) };
export const ATRIUM: Stil = { h: 6, boden: schach, decke: T.BU_DECKE_D, wand: wand(T.BU_STEIN0, T.BU_STEIN1, [], [2, T.BU_STEIN2]) };
export const BAR: Stil = { h: 3.5, boden: T.BU_MARMOR_D, decke: T.BU_DECKE_D, wand: wand(T.BU_HOLZ0, T.BU_HOLZ1, [[T.BU_BUCH1, 0.2]], [2, T.BU_HOLZ2]) };
export const SAAL: Stil = { h: 4, boden: (x, z) => (am(x, z) < 0.03 ? T.BU_MARMOR_BLUT : T.BU_MARMOR_D), decke: T.BU_DECKE_D, wand: wand(T.BU_HOLZ0, T.BU_HOLZ1, [], [2, T.BU_HOLZ2]) };

// ---------------------------------------------------------------- Leuchten
export const WEISS: Leuchtart = { tile: T.BU_LICHT_W, col: [0.66, 0.74, 0.84], r: 5.2 };
export const KALT: Leuchtart = { tile: T.BU_LICHT_K, col: [0.3, 0.72, 0.86], r: 5.2 };
export const GELBLICHT: Leuchtart = { tile: T.BU_LICHT_G, col: [0.86, 0.74, 0.34], r: 5 };
export const GOLDLICHT: Leuchtart = { tile: T.BU_LICHT_O, col: [0.98, 0.64, 0.28], r: 6 };
export const BLAU: Leuchtart = { tile: T.BU_LICHT_B, col: [0.18, 0.4, 1], r: 5.6 };
export const PINK: Leuchtart = { tile: T.BU_LICHT_P, col: [0.95, 0.24, 0.8], r: 5.6 };
export const SPOT: Leuchtart = { tile: T.BU_SPOT, col: [0.95, 0.68, 0.36], r: 4.6 };

// ---------------------------------------------------------------- Möbel
export const TISCH: Moebel = { h: 0.5, seite: T.BU_TISCH, oben: (x, z) => (am(x, z) < 0.12 ? T.BU_TISCH_BLUT : am(x, z) < 0.5 ? T.BU_TISCHP : T.BU_TISCHP2) };
export const KOJE: Moebel = { h: 1, seite: T.BU_KOJE, oben: T.BU_KOJEO };
export const TRESEN: Moebel = { h: 0.75, seite: T.BU_TRESEN, oben: T.BU_TRESENP };
export const KUEBEL: Moebel = { h: 0.5, seite: T.BU_KUEBEL, oben: T.BU_ERDE };
export const SOFA: Moebel = { h: 0.42, seite: T.BU_SOFA, oben: T.BU_SOFAP };
export const KARTON: Moebel = { h: 0.8, seite: T.BU_KARTON, oben: T.BU_KARTONP };
export const KARTON2: Moebel = { h: 1.7, seite: T.BU_KARTON, oben: T.BU_KARTONP };
export const KOFFER: Moebel = { h: 0.5, seite: T.BU_KOFFER, oben: T.BU_KOFFERP };
export const KONFERENZ: Moebel = { h: 0.5, seite: T.BU_KONF, oben: T.BU_KONFP };
export const REGAL: Moebel = { h: 2.5, seite: T.BU_REGAL0, hoch: (k, x, z) => T.BU_REGAL0 + Math.floor(am(x, z, k) * 3) };
export const BUECHER: Moebel = { h: 2.5, seite: T.BU_BUCH0, hoch: (k, x, z) => (am(x, z, k) < 0.5 ? T.BU_BUCH0 : T.BU_BUCH1) };
export const RACK: Moebel = { h: 2.25, seite: T.BU_RACK0, oben: T.BU_METALL1, hoch: (k, x, z) => T.BU_RACK0 + (am(x, z, k) < 0.08 ? 3 : Math.floor(am(x, z, k + 5) * 3)) };
export const AQUARIUM: Moebel = { h: 1.5, seite: (x, z, dx) => T.BU_AQUA + ((dx !== 0 ? z : x) & 1), oben: T.BU_KOJEO };
export const KLIMA: Moebel = { h: 1.1, seite: T.BU_KLIMA, oben: T.BU_KLIMAP };
export const SAEULE: Moebel = { h: 8, seite: T.BU_STEIN1, hoch: (k) => (k === 0 ? T.BU_STEIN0 : k === 2 ? T.BU_STEIN2 : T.BU_STEIN1) };
export const HOLZSAEULE: Moebel = { h: 8, seite: T.BU_HOLZ1, hoch: (k) => (k === 0 ? T.BU_HOLZ0 : k === 2 ? T.BU_HOLZ2 : T.BU_HOLZ1) };

// ---------------------------------------------------------------- Farbstimmung
const HIMMEL: Theme['sky'] = { top: [0.012, 0.014, 0.04], horizon: [0.16, 0.07, 0.2], auroraA: [0.1, 0.2, 0.5], auroraB: [0.5, 0.15, 0.5], moon: [0.95, 0.9, 0.82], moonDark: [0.55, 0.5, 0.52], halo: [0.35, 0.3, 0.5], ridge: [0.01, 0.01, 0.02] };
/** Innenraum: Nebelfarbe, Grundlicht, Dichte – und womit der Dunst gefärbt ist */
export const innen = (fog: [number, number, number], ambient: [number, number, number], fogDensity = 0.022, mist?: Theme['mist']): Theme => ({
  fog,
  fogDensity,
  ambient: [ambient[0] * 1.25, ambient[1] * 1.25, ambient[2] * 1.25],
  moonDir: [0.3, 0.8, 0.5],
  moonCol: [0, 0, 0],
  glow: [0, 0, 0],
  sky: HIMMEL,
  mist,
});
