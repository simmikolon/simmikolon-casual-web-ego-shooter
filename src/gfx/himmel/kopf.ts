// Was jeder gemalte Himmel gleich macht: die Schalter des Shaders, das Ablesen des Bildes und die Frage, welcher Himmelspunkt hier liegt.
import { HOCH, MOND_X, RUND } from '../../art/himmel/feld';
import { BAYER, HEAD } from '../shaders';

/** Kommazahl für den Shader */
export const f = (n: number): string => n.toFixed(1);

export const KOPF = `${HEAD}
uniform vec2 uRes;    // in Spielpixeln ...
uniform float uScale; // ... so viele Bildpixel hat jeder
uniform float uYaw;
uniform float uLift; // so weit (Spielpixel) hebt sich der Blick
uniform float uTanX;
uniform float uTime;
uniform float uRage;
// Farben der Arena: 0 Zenit, 1 Horizont, 2/3 Polarlicht, 4/5 Mond, 6 Hof, 7 Silhouette
uniform vec3 uSky[8];
uniform float uBlut; // Blutmond 0..1
// > 0: unter dem Horizont steht der Himmel noch einmal, auf dem Kopf – so sieht ihn, wer in eine Pfütze blickt
uniform float uMirror;
uniform sampler2D uBild; // siehe art/himmel
out vec4 o;
${BAYER}
const int W = ${RUND};
const int H = ${HOCH};
vec4 bild(int x, int y){ return texelFetch(uBild, ivec2(x, y), 0); }
int rund(int x){ return ((x % W) + W) % W; }
float hash(float n, float s){ vec2 p = fract(vec2(n, s) * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
// weiches Rauschen auf einem Ring aus n Feldern
float ring(float x, float n, float s){
  float i = floor(x), q = x - i;
  q = q * q * (3.0 - 2.0 * q);
  return mix(hash(mod(i, n), s), hash(mod(i + 1.0, n), s), q);
}
`;

/** Anfang von main(): x, y = Himmelspunkt (fy als Kommazahl, yy sicher im Bild), P = was dort gemalt ist, bau = Stadt, du = Abstand zur Mondachse */
export const ORT = `  vec2 fc = gl_FragCoord.xy / uScale;
  fc.y += uLift;
  float ang = uYaw + atan(((fc.x / uRes.x) * 2.0 - 1.0) * uTanX);
  int x = int(floor(mod(ang / 6.2831853, 1.0) * float(W))) % W;
  int y = int(floor((fc.y - uRes.y * 0.5) * 1.1));
  bool unten = uMirror > 0.5 && y < 0;
  if (unten) y = -1 - y;
  float dimm = unten ? 0.85 : 1.0;
  int yy = clamp(y, 0, H - 1);
  float fy = float(y);
  vec4 P = bild(x, yy);
  int bau = y < 0 ? 200 : int(P.b * 255.0 + 0.5);

  // (nur eine schmale Naht zwischen den Farbstufen ist gerastert, sonst sähe man überall ein Schachbrett)
  float naht = 0.5 + (bayer(ivec2(x, yy)) - 0.5) * 0.34;
  float du = float(x) - ${f(MOND_X)};
  du -= float(W) * floor(du / float(W) + 0.5);
`;
