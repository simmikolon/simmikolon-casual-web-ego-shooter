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

// ---------------------------------------------------------------- Bad
const mosaik = (x: number, z: number): number => (am(x, z) < 0.03 ? T.TU_MOSAIK_BLUT : T.TU_MOSAIK);
export const BAD: Stil = { h: 2.75, boden: mosaik, decke: platten, wand: wand(T.TU_BAD0, T.TU_BAD1, [[T.TU_BAD_BLUT, 0.08]]) };
export const BAD_DUNST: Stil = { ...BAD, mist: 0.34, mistTint: 1 };
export const SCHWIMMBAD: Stil = { h: 5, boden: T.TU_RAND, decke: T.BU_DECKE_D, wand: wand(T.TU_BAD0, T.TU_BAD1, [[T.TU_BAD_BLUT, 0.05]], [2, T.TU_MOSAIK_W]) };
export const BECKEN: Stil = { ...SCHWIMMBAD, boden: T.WATER, wasser: true };
export const SAUNA: Stil = { h: 2.75, boden: T.TU_SAUNA_B, decke: T.TU_SAUNA, wand: wand(T.TU_SAUNA, T.TU_SAUNA), mist: 0.3 };

// ---------------------------------------------------------------- Labor
const laborboden = (x: number, z: number): number => (am(x, z) < 0.045 ? T.TU_LAB_GIFT : T.TU_LAB);
const laborwand = wand(T.TU_LAB0, T.TU_LAB0, [[T.TU_LAB_BLUT, 0.08]], [1, T.TU_LAB1]);
export const LABOR: Stil = { h: 2.75, boden: laborboden, decke: T.TU_LAB_DECKE, wand: laborwand };
export const LABOR_DUNKEL: Stil = { ...LABOR, dark: true };
export const LABORHALLE: Stil = { ...LABOR, h: 4, decke: T.BU_ROHRE };
export const QUARANTAENE: Stil = { ...LABOR, h: 3.5, mist: 0.2, mistTint: 1 };

// ---------------------------------------------------------------- Rohbau
const estrich = (x: number, z: number): number => (am(x, z) < 0.2 ? T.TU_ESTRICH_NASS : T.TU_ESTRICH);
export const ROHBAU: Stil = { h: 3.5, boden: estrich, decke: T.TU_TRAPEZ, wand: wand(T.TU_ROH0, T.TU_ROH0, [[T.TU_ROH1, 0.22], [T.TU_ROH2, 0.16]]) };
export const VERSCHLAG: Stil = { ...ROHBAU, h: 2.75, wand: (k, x, z, dx, dz) => (am(x + dx * 0.3, z + dz * 0.3, 2) < 0.3 ? T.TU_PLANE : k === 0 && am(x, z, 4) < 0.2 ? T.TU_ROH2 : T.TU_SCHAL) };

// ---------------------------------------------------------------- Dachgarten
const wiese = (x: number, z: number): number => (am(x, z) < 0.3 ? T.TU_GRAS2 : T.TU_GRAS);
const pfad = (x: number, z: number): number => (am(x, z) < 0.35 ? T.TU_PFAD2 : T.TU_PFAD);
const gruen = (k: number, x: number, z: number): number => T.TU_GRUEN0 + (k === 0 ? 1 : Math.floor(am(x, z, k) * 3));
export const GARTEN: Stil = { h: 5, boden: wiese, decke: T.BU_DECKE_D, wand: gruen, offen: true };
export const HECKEN: Stil = { ...GARTEN, boden: (x, z) => (am(x, z, 5) < 0.24 ? T.TU_GRAS2 : pfad(x, z)), wand: () => T.TU_HECKE };
export const TEICH: Stil = { ...GARTEN, boden: T.WATER, wasser: true };
export const TREIBHAUS: Stil = { ...GARTEN, boden: (x, z) => ((x + 100) % 6 < 2 || (z + 100) % 7 < 2 ? pfad(x, z) : wiese(x, z)), mist: 0.22 };

// ---------------------------------------------------------------- Hotel
const hotelteppich = (x: number, z: number): number => (am(x, z) < 0.03 ? T.TU_HT_TEPPICH_BLUT : T.TU_HT_TEPPICH);
/** In jeder zweiten Mauerzelle eine Tür mit Nummer; manche steht einen Spalt offen */
const zimmerwand = (k: number, x: number, z: number, dx: number, dz: number): number => {
  const r = am(x + dx * 0.3, z + dz * 0.3);
  const tuer = ((dx !== 0 ? z : x) & 1) === 0 && r < 0.72,
    spalt = am(x, z, 7) < 0.16;
  if (k === 0) return tuer ? (spalt ? T.TU_HT_SPALT0 : T.TU_HT_TUER0) : r > 0.95 ? T.TU_HT_WAND_BLUT : T.TU_HT_WAND0;
  if (k === 1) return tuer ? (spalt ? T.TU_HT_SPALT1 : T.TU_HT_TUER1) : r > 0.9 ? T.TU_HT_WAND_RISS : T.TU_HT_WAND1;
  return T.TU_HT_FRIES;
};
export const HOTEL: Stil = { h: 2.5, boden: hotelteppich, decke: T.TU_HT_DECKE, wand: zimmerwand };
export const HOTEL_DUNKEL: Stil = { ...HOTEL, dark: true };
/** Salon und Zimmer: dieselbe Tapete, ohne Türen */
export const SALON: Stil = { h: 3.5, boden: hotelteppich, decke: T.TU_HT_DECKE, wand: wand(T.TU_HT_WAND0, T.TU_HT_WAND1, [[T.TU_HT_WAND_BLUT, 0.06]], [2, T.TU_HT_FRIES]) };
export const BALLSAAL: Stil = { h: 6, boden: (x, z) => (am(x, z) < 0.025 ? T.TU_HT_PARKETT_BLUT : T.TU_HT_PARKETT), decke: T.TU_HT_DECKE, wand: (k, x, z, dx) => (((dx !== 0 ? z : x) & 3) === 1 ? (k === 0 ? T.TU_HT_WAND0 : k === 2 ? T.TU_HT_FRIES : T.TU_HT_WAND1) : k === 0 ? T.TU_HT_SPIEGEL0 : k === 1 ? T.TU_HT_SPIEGEL1 : T.TU_HT_SPIEGEL2) };

// ---------------------------------------------------------------- Aquarium
const nass = (x: number, z: number): number => (am(x, z) < 0.3 ? T.TU_AQ_NASS : T.TU_AQ_BODEN);
export const TIEFE: Stil = { h: 2.75, boden: nass, decke: T.TU_AQ_DECKE, wand: wand(T.TU_AQ_WAND0, T.TU_AQ_WAND1, [[T.TU_AQ_BLUT, 0.06]], [1, T.TU_AQ_WELLE]) };
export const TIEFE_DUNKEL: Stil = { ...TIEFE, dark: true };
export const TIEFE_HALLE: Stil = { ...TIEFE, h: 5, wand: wand(T.TU_AQ_WAND0, T.TU_AQ_WAND1, [[T.TU_AQ_BLUT, 0.04]], [2, T.TU_AQ_WELLE]) };
/** ... und um das große Becken steht der kalte Dunst */
export const TIEFE_DUNST: Stil = { ...TIEFE_HALLE, mist: 0.3 };
export const TIEFE_BECKEN: Stil = { ...TIEFE_HALLE, boden: T.WATER, wasser: true };

// ---------------------------------------------------------------- Casino
const spielteppich = (x: number, z: number): number => (am(x, z) < 0.02 ? T.TU_CA_TEPPICH_BLUT : T.TU_CA_TEPPICH);
export const CASINO: Stil = { h: 3.5, boden: spielteppich, decke: T.TU_CA_DECKE, wand: wand(T.TU_CA_WAND0, T.TU_CA_WAND1, [], [2, T.TU_CA_WAND2]) };
export const CASINO_GANG: Stil = { h: 2.75, boden: spielteppich, decke: T.TU_CA_DECKE, wand: wand(T.TU_CA_WAND0, T.TU_CA_WAND2) };
export const CASINO_DUNKEL: Stil = { ...CASINO_GANG, dark: true };
export const TRESOR: Stil = { h: 3.5, boden: T.BU_MARMOR_D, decke: T.BU_DECKE_D, wand: (k, x, z) => (am(x, z, k) < 0.22 ? T.TU_CA_FACH_AUF : T.TU_CA_FACH) };
export const ROULETTE: Stil = { ...CASINO, h: 5, boden: (x, z) => (am(x, z) < 0.03 ? T.BU_MARMOR_BLUT : T.BU_MARMOR_D) };

// ---------------------------------------------------------------- Kapelle
const onyx = (x: number, z: number): number => (am(x, z, 2) < 0.05 ? T.TU_KA_GRAB : (x + z * 3) % 11 === 0 ? T.TU_KA_RABE : T.TU_KA_BODEN);
export const KRYPTA: Stil = { h: 3, boden: onyx, decke: T.TU_KA_DECKE, wand: wand(T.TU_KA_WAND0, T.TU_KA_WAND1, [], [2, T.TU_KA_WAND2]), mist: 0.2 };
export const KRYPTA_DUNKEL: Stil = { ...KRYPTA, dark: true };
export const KAPELLE: Stil = { h: 7, boden: onyx, decke: T.TU_KA_DECKE, wand: wand(T.TU_KA_WAND0, T.TU_KA_WAND1, [], [4, T.TU_KA_WAND2]) };
export const KAPELLE_NEBEN: Stil = { ...KAPELLE, h: 4, wand: wand(T.TU_KA_WAND0, T.TU_KA_WAND1, [], [2, T.TU_KA_WAND2]) };

// ---------------------------------------------------------------- Personalabteilung
const filz = (x: number, z: number): number => (am(x, z) < 0.025 ? T.TU_HR_TEPPICH_BLUT : T.TU_HR_TEPPICH);
/** (in Augenhöhe hängt ab und zu ein Plakat) */
const personalwand = (k: number, x: number, z: number, dx: number, dz: number): number => {
  const r = am(x + dx * 0.3, z + dz * 0.3);
  return k === 0 ? (r < 0.06 ? T.TU_HR_WAND_BLUT : T.TU_HR_WAND0) : k === 1 && r > 0.9 ? T.TU_HR_PLAKAT : T.TU_HR_WAND1;
};
export const PERSONAL: Stil = { h: 2.75, boden: filz, decke: platten, wand: personalwand };
export const PERSONAL_DUNKEL: Stil = { ...PERSONAL, dark: true };
export const PERSONAL_SAAL: Stil = { ...PERSONAL, h: 3.5 };
/** Die Wände sind Schubladen, bis unter die Decke */
export const AKTENSAAL: Stil = { ...PERSONAL_SAAL, wand: (k, x, z) => (am(x, z, k) < 0.08 ? T.TU_HR_AKTE_AUF : T.TU_HR_AKTE) };

// ---------------------------------------------------------------- Lüftung
const blechboden = (x: number, z: number): number => (am(x, z) < 0.05 ? T.TU_LU_BLUT : (x + z) % 5 === 0 ? T.TU_LU_RIPPE : T.TU_LU_BODEN);
const blechwand = (k: number, x: number, z: number, dx: number, dz: number): number => {
  const r = am(x + dx * 0.3, z + dz * 0.3);
  return k === 0 && r < 0.09 ? T.TU_LU_WAND_BLUT : k < 2 && r > 0.86 ? T.TU_LU_BEULE : T.TU_LU_WAND;
};
export const LUFTSCHACHT: Stil = { h: 2.5, boden: blechboden, decke: T.TU_LU_DECKE, wand: blechwand };
export const LUFTSCHACHT_DUNKEL: Stil = { ...LUFTSCHACHT, dark: true };
export const LUFTKAMMER: Stil = { ...LUFTSCHACHT, h: 3.5 };
export const FILTERKAMMER: Stil = { ...LUFTKAMMER, mist: 0.3 };
export const WAESCHER: Stil = { ...LUFTKAMMER, boden: (x, z) => (am(x, z) < 0.45 ? T.TU_LU_NASS : T.TU_LU_BODEN), mist: 0.2, mistTint: 1 };
export const SAMMLER: Stil = { ...LUFTSCHACHT, h: 4.5 };
/** Filtermatten in ihrem Rahmen; was darin hängen blieb, war einmal Haar */
export const FILTERWAND: Moebel = { h: 3, seite: T.TU_LU_FILTER, oben: T.TU_LU_DECKE, hoch: () => T.TU_LU_FILTER };

// ---------------------------------------------------------------- Heizung und Technik
const kellerboden = (x: number, z: number): number => (am(x, z) < 0.24 ? T.TU_TE_NASS : T.TU_TE_BODEN);
/** Sockel, darüber laufen Rohre; hier und da sitzt ein Handrad */
const rohrwand = (k: number, x: number, z: number, dx: number, dz: number): number => {
  const r = am(x + dx * 0.3, z + dz * 0.3);
  return k === 0 ? (r < 0.07 ? T.TU_TE_BLUT : T.TU_TE_WAND0) : k === 1 ? (r > 0.86 ? T.TU_TE_WAND2 : T.TU_TE_WAND1) : k % 3 === 0 ? T.TU_TE_WAND1 : T.TU_TE_WAND0;
};
export const HEIZUNG: Stil = { h: 2.75, boden: kellerboden, decke: T.TU_TE_DECKE, wand: rohrwand };
export const HEIZUNG_DUNKEL: Stil = { ...HEIZUNG, dark: true };
export const HEIZUNG_DAMPF: Stil = { ...HEIZUNG, mist: 0.36, mistTint: 1 };
export const ROSTGANG: Stil = { ...HEIZUNG, boden: T.TU_TE_ROST };
export const PUMPENHALLE: Stil = { ...HEIZUNG, h: 4 };
export const KESSELHAUS: Stil = { ...HEIZUNG, h: 6 };

// ---------------------------------------------------------------- Bank und Haupttresor
const bankboden = (x: number, z: number): number => (x % 4 === 1 && z % 4 === 1 ? T.TU_VA_ROSETTE : T.TU_VA_HALLE);
export const BANK: Stil = { h: 2.75, boden: bankboden, decke: T.TU_VA_DECKE, wand: wand(T.TU_VA_WAND0, T.TU_VA_WAND1, [], [2, T.TU_VA_WAND2]) };
export const BANK_DUNKEL: Stil = { ...BANK, dark: true };
export const SCHALTERHALLE: Stil = { ...BANK, h: 5, wand: wand(T.TU_VA_WAND0, T.TU_VA_WAND1, [], [4, T.TU_VA_WAND2]) };
export const SCHLEUSE: Stil = { h: 3.9, boden: T.TU_VA_BODEN, decke: T.TU_VA_DECKE, wand: (k, x, z) => (k === 1 && am(x, z) < 0.24 ? T.TU_VA_PANZER1 : T.TU_VA_PANZER0) };
export const HORT: Stil = { ...SCHLEUSE, h: 6 };
/** Schließfächer vom Boden bis zur Decke */
export const FAECHER: Stil = { ...TRESOR, boden: T.TU_VA_BODEN, decke: T.TU_VA_DECKE };

// ---------------------------------------------------------------- Großrechner
const rechenboden = (x: number, z: number): number => (am(x, z) < 0.05 ? T.TU_MF_KABEL : T.TU_MF_BODEN);
const rechenwand = (k: number, x: number, z: number, dx: number, dz: number): number => (k === 0 ? (am(x + dx * 0.3, z + dz * 0.3) < 0.07 ? T.TU_MF_BLUT : T.TU_MF_WAND0) : k === 1 || k === 4 ? T.TU_MF_WAND2 : T.TU_MF_WAND1);
export const RECHENWERK: Stil = { h: 2.75, boden: rechenboden, decke: T.TU_MF_DECKE, wand: rechenwand };
export const RECHENWERK_DUNKEL: Stil = { ...RECHENWERK, dark: true };
export const RECHENWERK_DUNST: Stil = { ...RECHENWERK, mist: 0.36, mistTint: 1 };
export const BANDSAAL: Stil = { ...RECHENWERK, h: 3.5 };
export const RECHENKERN: Stil = { ...RECHENWERK, h: 6 };

// ---------------------------------------------------------------- Poststelle
const postboden = (x: number, z: number): number => (am(x, z) < 0.025 ? T.TU_PO_BLUT : T.TU_PO_BODEN);
export const POST: Stil = { h: 2.75, boden: postboden, decke: T.TU_PO_DECKE, wand: wand(T.TU_PO_WAND0, T.TU_PO_WAND1, [[T.TU_PO_WAND_BLUT, 0.07]]) };
export const POST_DUNKEL: Stil = { ...POST, dark: true };
export const SORTIERHALLE: Stil = { ...POST, h: 4 };
/** Die Wände sind Fächer, und in einem davon steckt eine Hand */
export const FAECHERSAAL: Stil = { ...POST, h: 3.5, wand: (k, x, z) => (k === 2 ? T.TU_PO_WAND1 : am(x, z, k) < 0.07 ? T.TU_PO_FACH2 : T.TU_PO_FACH) };

// ---------------------------------------------------------------- Callcenter
const flieder = (x: number, z: number): number => (am(x, z) < 0.022 ? T.TU_CC_TEPPICH_BLUT : T.TU_CC_TEPPICH);
const callwand = (k: number, x: number, z: number, dx: number, dz: number): number => {
  const r = am(x + dx * 0.3, z + dz * 0.3);
  return k === 0 ? (r < 0.06 ? T.TU_CC_WAND_BLUT : T.TU_CC_WAND0) : k === 1 && r > 0.86 ? T.TU_CC_PLAKAT : T.TU_CC_WAND1;
};
export const CALL: Stil = { h: 2.75, boden: flieder, decke: T.TU_CC_DECKE, wand: callwand };
export const CALL_DUNKEL: Stil = { ...CALL, dark: true };
export const CALLSAAL: Stil = { ...CALL, h: 4 };

// ---------------------------------------------------------------- Sicherheitszentrale
const wachboden = (x: number, z: number): number => (am(x, z) < 0.03 ? T.TU_SI_BLUT : T.TU_SI_BODEN);
const wachwand = (k: number, x: number, z: number, dx: number, dz: number): number => (k === 1 ? T.TU_SI_WAND1 : k > 1 ? T.TU_SI_PLATTE : am(x + dx * 0.3, z + dz * 0.3) < 0.14 ? T.TU_SI_WAND2 : T.TU_SI_WAND0);
export const WACHE: Stil = { h: 2.75, boden: wachboden, decke: T.TU_SI_DECKE, wand: wachwand };
export const WACHE_DUNKEL: Stil = { ...WACHE, dark: true };
/** Zelle an Zelle; manche steht offen */
export const ZELLENTRAKT: Stil = { ...WACHE, h: 4, wand: (k, x, z, dx, dz) => {
  const n = dx !== 0 ? z : x;
  if (k > 1 || n % 4 === 3) return wachwand(k, x, z, dx, dz);
  return am(x + dx * 0.3, z + dz * 0.3, 4) < 0.2 ? T.TU_SI_ZELLE_AUF0 + k : T.TU_SI_ZELLE0 + k;
} };
export const LEITSTAND: Stil = { ...WACHE, h: 5 };
export const WAFFENKAMMER: Stil = { ...WACHE, h: 3.5 };
/** Die verschlossenen Lager: auf jeder Etage derselbe Stahl */
export const LAGERRAUM: Stil = { ...WACHE, h: 2.5 };

// ---------------------------------------------------------------- Maschinenraum der Aufzüge
const fettboden = (x: number, z: number): number => (am(x, z) < 0.18 ? T.TU_AM_OEL : T.TU_AM_BODEN);
const ziegelwand = (k: number, x: number, z: number, dx: number, dz: number): number => {
  const r = am(x + dx * 0.3, z + dz * 0.3);
  return k === 0 ? (r < 0.06 ? T.TU_AM_BLUT : T.TU_AM_WAND0) : am(dx !== 0 ? z : x, dx * 3 + dz, 2) < 0.2 ? T.TU_AM_WAND2 : T.TU_AM_WAND1;
};
export const WINDEN: Stil = { h: 2.75, boden: fettboden, decke: T.TU_AM_DECKE, wand: ziegelwand };
export const WINDEN_DUNKEL: Stil = { ...WINDEN, dark: true };
export const WINDEN_DUNST: Stil = { ...WINDEN, mist: 0.32 };
export const WINDENHALLE: Stil = { ...WINDEN, h: 6 };

// ---------------------------------------------------------------- Leuchten
export const GIFTGRUEN: Leuchtart = { tile: T.BU_LICHT_K, col: [0.26, 0.9, 0.34], r: 5.4 };
/** (weiße Wände: da genügt ein Drittel) */
export const LABORWEISS: Leuchtart = { tile: T.BU_LICHT_W, col: [0.23, 0.27, 0.29], r: 5.2 };
export const TUERKIS: Leuchtart = { tile: T.BU_LICHT_K, col: [0.16, 0.78, 0.8], r: 5.8 };
export const WEISS: Leuchtart = { tile: T.BU_LICHT_W, col: [0.66, 0.74, 0.84], r: 5.2 };
export const KALT: Leuchtart = { tile: T.BU_LICHT_K, col: [0.3, 0.72, 0.86], r: 5.2 };
export const GELBLICHT: Leuchtart = { tile: T.BU_LICHT_G, col: [0.86, 0.74, 0.34], r: 5 };
export const GOLDLICHT: Leuchtart = { tile: T.BU_LICHT_O, col: [0.98, 0.64, 0.28], r: 6 };
export const BLAU: Leuchtart = { tile: T.BU_LICHT_B, col: [0.18, 0.4, 1], r: 5.6 };
export const PINK: Leuchtart = { tile: T.BU_LICHT_P, col: [0.95, 0.24, 0.8], r: 5.6 };
export const SPOT: Leuchtart = { tile: T.BU_SPOT, col: [0.95, 0.68, 0.36], r: 4.6 };

export const KERZENLICHT: Leuchtart = { tile: T.BU_SPOT, col: [1, 0.56, 0.22], r: 5 };
export const VIOLETT: Leuchtart = { tile: T.BU_LICHT_P, col: [0.52, 0.2, 1], r: 5.8 };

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

export const SPIND: Moebel = { h: 2, seite: T.TU_SPIND, oben: T.BU_METALL1, hoch: (k, x, z) => (k === 0 && am(x, z, 6) < 0.25 ? T.TU_SPIND_AUF : T.TU_SPIND) };
export const SAUNABANK: Moebel = { h: 0.5, seite: T.TU_SAUNA, oben: T.TU_SAUNA_B };
export const OFEN: Moebel = { h: 0.9, seite: T.BU_KLIMA, oben: T.BU_KIES };
export const LABTISCH: Moebel = { h: 0.75, seite: T.TU_LABTISCH, oben: T.TU_LABTISCHP };
export const TANK: Moebel = { h: 3, seite: T.TU_TANK0, oben: T.BU_METALL1, hoch: (k) => T.TU_TANK0 + k };
export const STAHLTRAEGER: Moebel = { h: 8, seite: T.TU_TRAEGER, hoch: () => T.TU_TRAEGER };
export const SACK: Moebel = { h: 0.9, seite: T.TU_ZEMENT, oben: T.TU_ZEMENTP };
export const BRETTER: Moebel = { h: 0.45, seite: T.TU_SCHAL, oben: T.TU_SCHAL };
export const PLANE: Moebel = { h: 2.25, seite: T.TU_PLANE, oben: T.TU_SCHAL, hoch: () => T.TU_PLANE };
export const BEET: Moebel = { h: 0.6, seite: T.TU_BEET, oben: T.TU_GRAS };
export const HECKE: Moebel = { h: 1.25, seite: T.TU_HECKE, oben: T.TU_HECKEP, hoch: () => T.TU_HECKE };

export const BETT: Moebel = { h: 0.5, seite: T.TU_HT_BETT, oben: T.TU_HT_BETTP };
export const KOPFKISSEN: Moebel = { h: 0.56, seite: T.TU_HT_BETT, oben: T.TU_HT_KISSEN };
export const TAFEL: Moebel = { h: 0.56, seite: T.TU_HT_TUCH, oben: T.TU_HT_TUCHP };
export const SAALSAEULE: Moebel = { h: 8, seite: T.TU_HT_WAND1, hoch: (k) => (k === 0 ? T.TU_HT_WAND0 : k === 2 ? T.TU_HT_FRIES : T.TU_HT_WAND1) };
export const SCHAUBECKEN: Moebel = { h: 3, seite: T.TU_AQ_BECKEN0, oben: T.BU_METALL1, hoch: (k) => T.TU_AQ_BECKEN0 + Math.min(2, k) };
/** Die Pfosten des großen Beckens: dieselben Platten wie die Wand */
export const TIEFE_PFOSTEN: Moebel = { h: 8, seite: T.TU_AQ_WAND1, hoch: (k) => (k === 0 ? T.TU_AQ_WAND0 : k === 2 ? T.TU_AQ_WELLE : T.TU_AQ_WAND1) };
export const RIFF: Moebel = { h: 0.9, seite: T.TU_AQ_RIFF, oben: T.TU_AQ_RIFFP };
export const RIFF_HOCH: Moebel = { h: 2, seite: T.TU_AQ_RIFF, oben: T.TU_AQ_RIFFP, hoch: () => T.TU_AQ_RIFF };
export const AUTOMAT: Moebel = { h: 2, seite: T.TU_CA_AUTOMAT0, oben: T.BU_KOJEO, hoch: (k) => T.TU_CA_AUTOMAT0 + k };
export const KARTENTISCH: Moebel = { h: 0.56, seite: T.TU_CA_TISCH, oben: T.TU_CA_KARTEN };
export const TABLEAU: Moebel = { h: 0.56, seite: T.TU_CA_TISCH, oben: T.TU_CA_TABLEAU };
export const BARREN: Moebel = { h: 0.9, seite: T.TU_CA_BARREN, oben: T.TU_CA_BARRENP };
export const LACKSAEULE: Moebel = { h: 8, seite: T.TU_CA_WAND1, hoch: (k) => (k === 0 ? T.TU_CA_WAND0 : k === 2 ? T.TU_CA_WAND2 : T.TU_CA_WAND1) };
export const KIRCHENBANK: Moebel = { h: 0.55, seite: T.TU_KA_BANK, oben: T.TU_KA_BANKP };
export const PFEILER: Moebel = { h: 8, seite: T.TU_KA_PFEILER1, hoch: (k) => (k === 0 ? T.TU_KA_PFEILER0 : T.TU_KA_PFEILER1) };
export const BEICHTSTUHL: Moebel = { h: 2, seite: T.TU_KA_BEICHT0, oben: T.TU_KA_BANKP, hoch: (k) => T.TU_KA_BEICHT0 + k };
export const GRABMAL: Moebel = { h: 0.6, seite: T.TU_KA_WAND1, oben: T.TU_KA_GRAB };
export const ORGEL: Moebel = { h: 8, seite: T.TU_KA_ORGEL1, hoch: (k) => (k === 0 ? T.TU_KA_ORGEL0 : T.TU_KA_ORGEL1) };

export const AKTENSCHRANK: Moebel = { h: 2, seite: T.TU_HR_AKTE, oben: T.TU_HR_AKTEP, hoch: (k, x, z) => (am(x, z, k) < 0.14 ? T.TU_HR_AKTE_AUF : T.TU_HR_AKTE) };
export const AKTENBOCK: Moebel = { h: 1, seite: T.TU_HR_AKTE, oben: T.TU_HR_AKTEP };
export const STELLWAND: Moebel = { h: 1.25, seite: T.TU_HR_STELL, oben: T.TU_HR_STELLP };
export const PULT: Moebel = { h: 0.75, seite: T.TU_HR_PULT, oben: T.TU_HR_PULTP };
/** Ein Kessel ist drei Zellen breit: in der Mitte Feuertür und Uhren, daneben genietetes Blech */
export const KESSEL: Moebel = { h: 3, seite: T.TU_TE_KESSEL0, oben: T.TU_TE_KESSEL2, hoch: (k) => T.TU_TE_KESSEL0 + Math.min(2, k) };
export const KESSELBLECH: Moebel = { h: 3, seite: T.TU_TE_KESSEL2, oben: T.TU_TE_KESSEL2, hoch: () => T.TU_TE_KESSEL2 };
export const PUMPE: Moebel = { h: 1, seite: T.TU_TE_PUMPE, oben: T.TU_TE_PUMPEP };
export const TRAFO: Moebel = { h: 2, seite: T.TU_TE_TRAFO0, oben: T.BU_METALL1, hoch: (k) => T.TU_TE_TRAFO0 + Math.min(1, k) };
export const SCHALTKASTEN: Moebel = { h: 2, seite: T.TU_TE_KASTEN0, oben: T.BU_METALL1, hoch: (k) => T.TU_TE_KASTEN0 + Math.min(1, k) };
export const SCHALTER: Moebel = { h: 1, seite: T.TU_VA_SCHALTER, oben: T.TU_VA_SCHALTERP };
export const BANKSAEULE: Moebel = { h: 8, seite: T.TU_VA_WAND1, hoch: (k) => (k === 0 ? T.TU_VA_WAND0 : k === 4 ? T.TU_VA_WAND2 : T.TU_VA_WAND1) };
export const BARREN_HOCH: Moebel = { h: 1.8, seite: T.TU_CA_BARREN, oben: T.TU_CA_BARRENP, hoch: () => T.TU_CA_BARREN };
export const BARREN_TURM: Moebel = { h: 2.7, seite: T.TU_CA_BARREN, oben: T.TU_CA_BARRENP, hoch: () => T.TU_CA_BARREN };
export const BANDMASCHINE: Moebel = { h: 2, seite: T.TU_MF_BAND0, oben: T.BU_METALL1, hoch: (k) => T.TU_MF_BAND0 + Math.min(1, k) };
export const KONSOLE: Moebel = { h: 0.85, seite: T.TU_MF_KONSOLE, oben: T.TU_MF_KONSOLEP };
/** Der Kern von CORVAC, 3 × 3: in der Mitte jeder Seite sitzt das, womit er denkt */
export const KERN: Moebel = { h: 8, seite: T.TU_MF_KERN0, hoch: (k) => (k % 3 === 0 ? T.TU_MF_KERN0 : T.TU_MF_KERN2) };
export const KERN_HIRN: Moebel = { h: 8, seite: T.TU_MF_KERN0, hoch: (k) => (k === 1 || k === 4 ? T.TU_MF_KERN1 : k % 3 === 0 ? T.TU_MF_KERN0 : T.TU_MF_KERN2) };
export const SORTIERREGAL: Moebel = { h: 2, seite: T.TU_PO_FACH, oben: T.BU_KARTONP, hoch: (k, x, z) => (am(x, z, k) < 0.1 ? T.TU_PO_FACH2 : T.TU_PO_FACH) };
export const PAKETE: Moebel = { h: 1, seite: T.TU_PO_KISTE, oben: T.TU_PO_KISTEP };
export const PAKETTURM: Moebel = { h: 2, seite: T.TU_PO_KISTE, oben: T.TU_PO_KISTEP, hoch: () => T.TU_PO_KISTE };
export const FRANKIER: Moebel = { h: 2, seite: T.TU_PO_MASCHINE0, oben: T.BU_METALL1, hoch: (k) => T.TU_PO_MASCHINE0 + Math.min(1, k) };
export const CALLKOJE: Moebel = { h: 1.25, seite: T.TU_CC_KOJE, oben: T.TU_CC_KOJEP };
export const ZELLE: Moebel = { h: 2, seite: T.TU_SI_ZELLE0, oben: T.BU_METALL1, hoch: (k, x, z) => (am(x, z, 4) < 0.25 ? T.TU_SI_ZELLE_AUF0 : T.TU_SI_ZELLE0) + Math.min(1, k) };
export const WAFFENSCHRANK: Moebel = { h: 2, seite: T.TU_SI_WAFFEN0, oben: T.BU_METALL1, hoch: (k, x, z) => (am(x, z, 4) < 0.45 ? T.TU_SI_LEER0 : T.TU_SI_WAFFEN0) + Math.min(1, k) };
export const LEITPULT: Moebel = { h: 0.85, seite: T.TU_SI_PULT, oben: T.TU_SI_PULTP };
export const WINDE: Moebel = { h: 1, seite: T.TU_AM_MOTOR, oben: T.TU_AM_MOTORP };
export const RELAIS: Moebel = { h: 2, seite: T.TU_AM_RELAIS0, oben: T.BU_METALL1, hoch: (k) => T.TU_AM_RELAIS0 + Math.min(1, k) };
export const PFOSTEN: Moebel = { h: 8, seite: T.TU_AM_PFOSTEN, hoch: () => T.TU_AM_PFOSTEN };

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
