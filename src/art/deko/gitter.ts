// Das Fallgitter (game/mechanics/gates.ts): eine Zelle breit, zwei hoch, vier Stäbe hinter vier Bändern, unten Dornen. Seitlich kachelt es nahtlos;
// wird es hochgezogen, verschwindet der obere Teil im Sturz. Man steht davor und wartet, also ist es geschmiedet und nicht gestrichelt:
// jeder Stab vom Hammer uneben, blanke Kanten, Nieten mit Rostfahnen darunter, die Dornen ausgeschmiedet.
import { hex, Pix, ramp, type Col } from '../../gfx/pix';
import { clamp } from '../../core/util';
import { cell, cloud, TAU, type Deko } from './werkzeug';

const W = 64,
  H = 128;
const EISEN = ramp('#07080c', '#11131a', '#1d212b', '#2f3441', '#474f60', '#667184', '#8b97a9', '#b4bfcc');
const ROST = ramp('#0a0605', '#18100b', '#2a1b12', '#3f291b', '#573a26', '#6f4e33', '#876444', '#a17e5a');
const FUGE = hex('#040406');
/** Mitte der Stäbe und Oberkante der Bänder; ein Band ist 8 hoch, ein Stab 7 breit */
const STAB = [9, 25, 41, 57];
const BAND = [10, 42, 74, 106];
const FUSS = 114;

/** Rauschen, das links an rechts passt */
const rund = (x: number, y: number, r: number, h: number, seed: number): number =>
  cloud(((W / TAU) * Math.cos((x / W) * TAU)) / r + 20, y / h + 9, ((W / TAU) * Math.sin((x / W) * TAU)) / r + 20, seed);

function gitter(): Pix {
  const p = new Pix(W, H);
  /** ein Punkt Eisen: l = Licht in Stufen, nah = wie viel Rost der Ort anzieht */
  const punkt = (x: number, y: number, l: number, nah: number): void => {
    const fein = rund(x, y, 1.6, 2, 881);
    const n = rund(x, y, 5, 8, 882) * 0.66 + fein * 0.34 + nah;
    let R: Col[] = EISEN;
    if (n > 0.65) {
      R = ROST;
      // die Narbe innen hell und löchrig, ihr Saum dunkel
      l += n > 0.77 ? (fein > 0.72 ? -2.4 : 0.5) : n > 0.7 ? -0.2 : -1.3;
    } else if (n > 0.59) l -= 0.9;
    else l += (fein - 0.5) * 1.5;
    p.set(((x % W) + W) % W, y, R[clamp(Math.round(l), 0, 7)]);
  };
  /** Rost um die Niete darüber: ein Hof, und eine Fahne, die am Stab herunterläuft */
  const fahne = (dx: number, y: number, k: number): number => {
    let r = 0;
    for (const [i, b] of BAND.entries()) {
      const v = y - (b + 8),
        L = 9 + 13 * cell(k, i, 0, 883);
      if (v >= 0 && v < L) r = Math.max(r, 0.26 * (1 - v / L) - 0.05 * Math.abs(dx - 1.5 + 3 * cell(k, i, 1, 883)));
    }
    return r;
  };
  for (const [k, cx] of STAB.entries()) {
    for (let y = 0; y < H; y++) {
      // geschmiedet, nicht gezogen: er wandert ein wenig und ist mal dicker, mal dünner
      const m = cx + 0.7 * (cloud(k * 9 + 3, y / 19, 0, 884) - 0.5),
        dick = cloud(k * 9 + 5, y / 7, 0, 885);
      let w = 3 + 0.55 * dick;
      if (y >= FUSS) {
        // der Dorn: ein Kragen, dann breit ausgeschlagen und zur Spitze gezogen
        const t = (y - FUSS) / (H - 0.5 - FUSS - (k % 2) * 1.5);
        if (t > 1) continue;
        w = t < 0.16 ? 4.5 : Math.max(0.5, 4.1 * (1 - t) ** 0.8 * (1 - 0.18 * (cloud(k * 9, y / 2.5, 0, 886) - 0.2)));
      }
      for (let x = Math.floor(m - w); x <= Math.ceil(m + w); x++) {
        const u = (x + 0.5 - m) / w;
        if (Math.abs(u) > 1) continue;
        // vierkantig, eine Kante nach vorn: links im Licht, rechts im Schatten; jeder Hammerschlag eine eigene Fläche
        const schlag = cell(k, Math.floor((y + 40 + (u > -0.15 ? 3 : 0)) / 6), u > -0.15 ? 1 : 0, 887) - 0.5;
        let l = u < -0.15 ? 4.2 + schlag * 1.6 - (u < -0.72 ? 1.3 : 0) : 2.1 + schlag * 1.2 - (u > 0.72 ? 1.4 : 0);
        if (Math.abs(u + 0.15) < 0.17) l = 5 + schlag * 2;
        if (dick > 0.72 && u < 0) l += 0.6;
        // unter jedem Band liegt sein Schatten
        for (const b of BAND) if (y >= b + 8 && y < b + 11) l -= (b + 11 - y) * 0.85;
        if (y >= FUSS) {
          const v = y - FUSS;
          if (v < 3) l += v === 0 ? 1.4 : v === 2 ? -1.8 : 0.2;
          else l += u < -0.15 ? 0.6 : 0;
          // was daran hing, ist braun angetrocknet
          if (v > 4 && cloud(x / 2.4, y / 4, k, 888) > 0.56) {
            p.set(x, y, ROST[clamp(Math.round(l * 0.55), 0, 3)]);
            continue;
          }
        }
        punkt(x, y, l, fahne(x - cx, y, k) - (Math.abs(u + 0.15) < 0.17 ? 0.05 : 0));
      }
    }
  }
  for (const [i, b] of BAND.entries()) {
    for (let x = 0; x < W; x++) {
      // die Bänder sind flach, an den Rändern ausgefranst vom Schmieden
      const o = rund(x, i * 31, 2.6, 5, 889) > 0.66 ? 1 : 0,
        u = rund(x, i * 31 + 9, 2.6, 5, 890) > 0.68 ? 1 : 0;
      for (let v = o; v < 8 - u; v++) {
        const beule = rund(x, b + v, 3.4, 4, 891) - 0.5;
        let l = v === o ? 6.2 : v === o + 1 ? 5 : v < 5 ? 3.9 : v === 7 - u ? 1 : 2.8;
        l += beule * 2.2;
        punkt(x, b + v, l, v > 5 ? 0.07 : v < 2 ? -0.07 : 0);
      }
    }
    // die Nieten auf den Kreuzungen: rund gestaucht, Glanz links oben, Fuge ringsum, Rost darunter
    for (const [k, cx] of STAB.entries()) {
      const x0 = cx + (cell(k, i, 2, 892) > 0.6 ? 1 : 0),
        y0 = b + 4;
      for (let y = -4; y < 4; y++) for (let x = -4; x < 4; x++) {
        const dx = x + 0.5,
          dy = y + 0.5,
          d = Math.hypot(dx, dy);
        if (d > 3.7) continue;
        if (d > 2.75) {
          if (dx + dy > 0.5) p.set(x0 + x, y0 + y, FUGE);
        } else punkt(x0 + x, y0 + y, 4.2 - (dx + dy) * 1.05 + (dx < 0 && dy < 0 && d < 1.8 ? 1.2 : 0), dy > 1 ? 0.12 : -0.12);
      }
    }
  }
  // dunkle Kante im Schatten der Stäbe und Bänder, damit es sich vom Gang dahinter löst (über den Rand hinweg, es kachelt)
  const da = (x: number, y: number): boolean => y >= 0 && y < H && p.d[(y * W + ((x + W) % W)) * 4 + 3] > 0;
  const rand: [number, number][] = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (!da(x, y) && (da(x - 1, y) || (da(x, y - 1) && y < FUSS))) rand.push([x, y]);
  for (const [x, y] of rand) p.set(x, y, FUGE);
  return p;
}

export const gitterDeko: Deko = { gate: gitter };
