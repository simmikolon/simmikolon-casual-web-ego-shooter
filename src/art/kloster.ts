// Die Farben des Klosterhofs, die sich seine Bilder teilen: Fenster (deko/kloster-glas.ts), Türme und Gerät (deko/kloster-bau.ts), Standbilder,
// Bäume, Rosen und Gräber (deko/kloster.ts), Kerzen und Leuchter (deko/kerzen.ts).
import { ramp, emi, hex, type Col } from '../gfx/pix';

export const OUT = hex('#0a0711');
export const STONE = ramp('#17131f', '#2b2539', '#433b57', '#5f5577', '#81769b', '#aca2c4', '#d3cbe4');
export const GOLD = ramp('#2a1a0c', '#553512', '#8a5c1e', '#c08a34', '#ecc56a');
export const IRON = ramp('#0b0a0f', '#17161e', '#272631', '#3c3b49', '#59586e', '#8583a0');
export const WOOD = ramp('#150d13', '#2b1a22', '#46282e', '#663c38', '#875846', '#a87a5c');
export const BARK = ramp('#100c14', '#1f1822', '#332834', '#4b3c49', '#695766', '#8b7787');
export const LEAF = ramp('#0d1f1e', '#143230', '#1e4d43', '#2e6e58', '#52987a');
export const TURF = ramp('#0e1a1c', '#152a2a', '#1f403c', '#2f5a4e', '#4a7c66');
export const PLUME = ramp('#07060c', '#100e18', '#1c1928', '#2e2a42', '#4a4566');
export const ROSE = ['#7a0f56', '#c91f8e', '#ff4fc4', '#ffc2ec'].map((c) => emi(c));
export const FLAME = ['#c94f14', '#ff9a2e', '#ffd46a', '#fff6d0'].map((c) => emi(c));
/** Glasfarben, je vom Schatten zum Licht */
export const GLASS: Record<string, Col[]> = {
  m: ['#5c0e4c', '#a81c84', '#ff3dc8', '#ffa8ec'].map((c) => emi(c)),
  c: ['#0b4660', '#1287a8', '#38d8f5', '#c0faff'].map((c) => emi(c)),
  v: ['#34186e', '#6a35c4', '#a868ff', '#e2ccff'].map((c) => emi(c)),
  a: ['#7a3c0c', '#c8761c', '#ffb83c', '#ffeeb0'].map((c) => emi(c)),
  g: ['#0c4c34', '#168a5a', '#3df0a0', '#ccffe6'].map((c) => emi(c)),
};
export const EYE = emi('#6df6ff');
