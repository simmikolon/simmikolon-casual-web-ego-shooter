// Was beim Treffer durch die Luft fliegt: der Schwall, mit dem es herausspritzt, und die Brocken, in die einer zerreißt.
//
// Schwall und Klumpen sind in Grau gezeichnet, das Spiel färbt sie in der Sorte, die gerade fließt (game/gore/juice.ts).
// Fleisch, Rippen, Darm und Auge haben ihre eigenen Farben. Brocken drehen sich in Vierteln – so bleibt jedes Pixel eins.
import { Pix, hex, type Col } from '../gfx/pix';
import { mulberry32 } from '../core/util';

const PALE = hex('#ffffff'),
  MID = hex('#a8a8a8'),
  DARK = hex('#626262'),
  DEEP = hex('#363636');

/** Bilder des Schwalls: klein (ein Treffer) und groß (ein Tod) */
export const SPURT_FRAMES = 6;

/** Ein Schwall reißt auf, wird zum Kranz und zerfällt in Tropfen. N = Kantenlänge, seed = welcher */
function spurt(N: number, seed: number, frame: number): Pix {
  const p = new Pix(N, N);
  const rng = mulberry32(seed);
  const c = N / 2;
  // (schon im ersten Bild reißt er auf: eine Kugel sähe nach Ball aus)
  const k = (frame + 1.6) / (SPURT_FRAMES + 0.6);
  // erst schnell, dann hängt es in der Luft – und sinkt
  const reach = 1 - (1 - k) ** 2.4;
  const sink = k * k * N * 0.1;
  const jets = Math.round(N * 0.62);
  for (let i = 0; i < jets; i++) {
    const a = rng() * 6.283,
      far = (0.35 + 0.65 * rng()) * N * 0.46,
      fat = (0.4 + rng()) * N * 0.036,
      lag = rng();
    const r1 = far * reach,
      // vorn löst sich der Strahl vom Körper: hinter ihm wird es leer
      r0 = far * Math.max(0, reach - 0.42 + 0.3 * (1 - k) - lag * 0.12);
    const w = fat * (1.15 - k * 0.8);
    if (w < 0.32) continue;
    const ca = Math.cos(a),
      sa = Math.sin(a) * 0.86;
    const x1 = c + ca * r1,
      y1 = c + sa * r1 + sink * (0.5 + lag);
    if (k < 0.75) p.line(c + ca * r0, c + sa * r0 + sink * 0.4, x1, y1, lag > 0.6 ? MID : lag > 0.25 ? DARK : DEEP);
    p.disc(x1, y1, w, w, lag > 0.8 ? PALE : lag > 0.42 ? MID : DARK);
  }
  // der Kern: ein zerfetzter Klumpen aus vielen Klecksen, der schnell aufreißt
  const core = N * 0.14 * (1 - k * 1.2);
  if (core > 0.5) {
    for (let i = 0; i < 22; i++) {
      const a = rng() * 6.283,
        far = Math.sqrt(rng()) * core,
        w = core * (0.16 + 0.26 * rng());
      // außen und unten im Schatten, oben ein paar Lichter
      const y = Math.sin(a) * far;
      p.disc(c + Math.cos(a) * far, c + y, w, w * 0.9, far > core * 0.72 ? DEEP : y > core * 0.25 ? DARK : rng() < 0.3 ? PALE : rng() < 0.55 ? MID : DARK);
    }
  }
  return p;
}

// ---------------------------------------------------------------- Brocken

const FLESH: Record<string, Col> = { o: hex('#2a0508'), d: hex('#5a0b10'), r: hex('#93151a'), h: hex('#c9333a'), p: hex('#e8848a'), b: hex('#d8c8a4'), B: hex('#f4ead0'), g: hex('#8c7a58') };
const GREYS: Record<string, Col> = { o: DEEP, d: DARK, r: MID, h: PALE, p: PALE, b: MID, B: PALE, g: DARK };
const EYE: Record<string, Col> = { o: hex('#3a0b10'), w: hex('#efe6da'), W: hex('#ffffff'), i: hex('#d8a020'), k: hex('#100808'), r: hex('#b02028') };

const LUMP = ['..ooo...', '.ohhro..', 'ohprrdo.', 'orrrdddo', 'ordrrdo.', '.oddddo.', '..oooo..'];
const CHUNK = ['.oooo....', 'ohhrroo..', 'orprrrdo.', '.orrddrdo', '..oddrddo', '...ooddo.', '.....oo..'];
const SHANK = ['..........bB', '.ooo....bBb.', 'ohrroobBbg..', 'orprrdrbg...', 'ordrrddo....', '.oddddo.....', '..oooo......'];
const RIBS = ['.b...b...b.', 'bB..bB..bB.', 'bg..bg..bg.', 'bB..bB..bBo', 'obrrobrrobd', 'ohrprrhrrdo', '.orrddrrdo.', '..ooooooo..'];
const GUT = ['.oo.....oo..', 'ohro..oohro.', 'orpooohrpro.', 'ordrrprroddo', '.oddrrddo.oo', '..ooooo.....'];
const BONE = ['.b.......b.', 'bBb.....bBb', '.bBBBBBBBb.', 'bgbggggggbg', '.g.......g.'];
const BALL = ['.ooo.', 'owWwo', 'oWikw', 'owiwr', '.orr.'];

export type Piece = 'lump' | 'chunk' | 'shank' | 'ribs' | 'gut' | 'bone' | 'ball';

/** Ein Viertel weiter gedreht */
function quarter(s: Pix): Pix {
  const p = new Pix(s.h, s.w);
  for (let y = 0; y < s.h; y++)
    for (let x = 0; x < s.w; x++) {
      const i = (y * s.w + x) * 4,
        j = (x * s.h + (s.h - 1 - y)) * 4;
      p.d.set(s.d.subarray(i, i + 4), j);
    }
  return p;
}

export function goreSprites(): Record<string, Pix> {
  const s: Record<string, Pix> = {};
  for (let v = 0; v < 2; v++)
    for (let f = 0; f < SPURT_FRAMES; f++) {
      s[`spurt${v}_${f}`] = spurt(30, 11 + v * 7, f);
      s[`gush${v}_${f}`] = spurt(48, 41 + v * 5, f);
    }
  const piece = (name: string, rows: string[], pal: Record<string, Col>): void => {
    let p = new Pix(Math.max(...rows.map((r) => r.length)), rows.length);
    p.stamp(0, 0, rows, pal);
    for (let r = 0; r < 4; r++) {
      s[`gib_${name}${r}`] = p;
      p = quarter(p);
    }
  };
  piece('lump', LUMP, FLESH);
  piece('chunk', CHUNK, FLESH);
  piece('shank', SHANK, FLESH);
  piece('ribs', RIBS, FLESH);
  piece('gut', GUT, FLESH);
  piece('bone', BONE, FLESH);
  piece('ball', BALL, EYE);
  // dasselbe in Grau: für alles, was kein Fleisch ist
  piece('glump', LUMP, GREYS);
  piece('gchunk', CHUNK, GREYS);
  return s;
}
