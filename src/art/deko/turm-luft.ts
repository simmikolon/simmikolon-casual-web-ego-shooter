// Corvin Tower: was in der Lüftung an der Wand sitzt, auf dem Blech liegt – und was man durch die Gitter im Boden sieht.
// 64 Bildpunkte je Schritt, Licht von links oben.
import { emi, hex, Pix, ramp } from '../../gfx/pix';
import { mulberry32 } from '../../core/util';
import { bild, breite, etage, kiste, schrift } from './buero';
import type { Deko } from './werkzeug';

const ZINK = ramp('#0e1114', '#1b2126', '#2b333a', '#3f4a52', '#586670', '#768692', '#9fb0bb');
const GELB = ramp('#2e2206', '#56400b', '#866413', '#b58a1e', '#dcb23a', '#f6da7a');
const BLUT = ramp('#22060a', '#3e090d', '#5e1014', '#84191d');
const SCHWARZ = hex('#050608');

/** Lüftungsklappe in der Wand, einen Schritt groß */
const klappe = (): Pix =>
  bild(64, 64, (p) => {
    kiste(p, 2, 2, 60, 60, ZINK, 2), p.rect(8, 8, 48, 48, SCHWARZ);
    for (let y = 10; y < 54; y += 8) p.rect(8, y, 48, 5, ZINK[2]), p.rect(8, y, 48, 1, ZINK[4]), p.rect(8, y + 4, 48, 1, ZINK[1]);
    for (const [x, y] of [[5, 5], [58, 5], [5, 58], [58, 58]]) p.disc(x, y, 2, 2, ZINK[6]), p.set(x, y, ZINK[0]);
  });
/** ... und was von ihr übrig ist: ein Loch mit Kratzern am Rand */
const offen = (): Pix =>
  bild(64, 64, (p) => {
    kiste(p, 2, 2, 60, 60, ZINK, 3), p.rect(7, 7, 50, 50, hex('#020303'));
    p.rect(7, 7, 50, 3, ZINK[1]), p.rect(7, 7, 3, 50, ZINK[1]);
    const rng = mulberry32(7101);
    for (let i = 0; i < 11; i++) {
      const x = 9 + rng() * 42;
      p.line(x, 56, x + rng() * 6 - 3, 62, ZINK[6]);
    }
    p.capsule(54, 10, 60, 20, 2, 1.5, ZINK), p.disc(20, 58, 9, 3, BLUT[2]), p.disc(41, 57, 6, 3, BLUT[3]);
  });
/** Das Loch in der Decke, von unten */
const loch = (): Pix =>
  bild(64, 64, (p) => {
    p.rect(0, 0, 64, 64, ZINK[2]), p.rect(5, 5, 54, 54, hex('#020303')), p.rect(5, 5, 54, 2, ZINK[4]);
    for (const [x, y, u, v] of [[6, 14, 15, 17], [57, 40, 46, 45], [30, 57, 33, 47]]) p.capsule(x, y, u, v, 2.4, 1, ZINK);
  }, false);
const gitterLiegt = (): Pix =>
  bild(60, 60, (p) => {
    for (let y = 4; y < 56; y += 7) p.rect(4, y, 52, 3, ZINK[3]), p.rect(4, y, 52, 1, ZINK[5]);
    for (const k of [2, 54]) p.rect(k, 2, 4, 56, ZINK[4]), p.rect(2, k, 56, 4, ZINK[4]);
    p.rect(28, 4, 4, 52, ZINK[2]);
  });
/** Durch das Gitter im Boden: ein Büro, drei Schritte tiefer, von oben. Das Licht brennt noch. `art` 1: ein Konferenztisch, und alle sitzen noch daran */
const blick = (art: 0 | 1): Pix =>
  bild(128, 128, (p) => {
    const rng = mulberry32(7110 + art);
    for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) {
      const d = Math.hypot(x - 64, y - 64) / 90,
        n = rng() * 0.12;
      const k = Math.max(0.12, 0.86 - d * 0.7 + n);
      p.set(x, y, emi('#' + [88, 74, 46].map((c) => Math.round(c * k).toString(16).padStart(2, '0')).join('')));
    }
    const kopf = (x: number, y: number): void => {
      p.ball(x, y + 7, 10, 7, [hex('#10141a'), hex('#1b212a'), hex('#29313d')]), p.disc(x, y, 5, 5, hex('#2c1d14'));
    };
    if (art) {
      p.disc(64, 64, 34, 24, emi('#4a2c16')), p.disc(64, 62, 31, 21, emi('#6b4222'));
      for (let i = 0; i < 7; i++) kopf(64 + Math.cos(i * 0.9) * 43, 62 + Math.sin(i * 0.9) * 32);
      p.disc(70, 64, 13, 8, emi('#5a0c10')), p.rect(44, 58, 9, 12, emi('#c8c2b0'));
    } else {
      p.rect(22, 30, 58, 30, emi('#5d4428')), p.rect(22, 30, 58, 2, emi('#8a6a42'));
      p.rect(40, 34, 20, 7, emi('#1c2a3a')), p.rect(41, 35, 18, 4, emi('#8fd8ff')), p.rect(28, 44, 10, 12, emi('#c8c2b0')), p.rect(62, 46, 9, 11, emi('#c8c2b0'));
      kopf(51, 66), p.capsule(80, 92, 100, 100, 8, 7, [hex('#1b212a'), hex('#29313d'), hex('#3a4553')]), p.disc(74, 90, 6, 6, hex('#1c120e')), p.disc(70, 99, 15, 9, emi('#4a0a0e'));
    }
    // die Stäbe davor
    for (let k = 0; k < 128; k += 16) p.rect(k, 0, 5, 128, ZINK[2]), p.rect(k, 0, 1, 128, ZINK[4]), p.rect(0, k, 128, 5, ZINK[2]), p.rect(0, k, 128, 1, ZINK[4]);
    for (const k of [0, 122]) p.rect(k, 0, 6, 128, ZINK[3]), p.rect(0, k, 128, 6, ZINK[3]);
  }, false);
/** Warnschild am großen Ventilator */
const warnt = (): Pix =>
  bild(126, 62, (p) => {
    kiste(p, 0, 0, 126, 62, GELB, 4), p.rect(4, 4, 118, 20, SCHWARZ);
    schrift(p, 'MAIN FAN', 63 - breite('MAIN FAN', 2) / 2, 8, 2, () => GELB[5]);
    schrift(p, 'NEVER STOP IT', 63 - breite('NEVER STOP IT', 1) / 2, 32, 1, () => SCHWARZ), schrift(p, 'THEY LIKE THE NOISE', 63 - breite('THEY LIKE THE NOISE', 1) / 2, 44, 1, () => SCHWARZ);
  });

export const turmLuftDeko: Deko = {
  tu_etage_31: () => etage('31'),
  tu_klappe: klappe,
  tu_klappe_auf: offen,
  tu_luftloch: loch,
  tu_gitter_liegt: gitterLiegt,
  tu_blick_a: () => blick(0),
  tu_blick_b: () => blick(1),
  tu_hauptventilator: warnt,
};
