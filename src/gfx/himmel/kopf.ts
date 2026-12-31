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

/** Polarlicht (Klosterhof und Mahlstrom): vorhang(u, y, nr) */
export const VORHANG = `// Polarlicht: Vorhänge, deren Stoff Falten wirft. u = Ort rundum (0..1), y = Höhe. x = Stärke, y = Höhe über dem Saum
vec2 vorhang(float u, float y, float nr){
  float t = uTime;
  float saum = 58.0 + nr * 17.0
    + 30.0 * (ring(u * 6.0 + t * 0.009, 6.0, 11.0 + nr) - 0.5)
    + 13.0 * (ring(u * 17.0 - t * 0.023, 17.0, 12.0 + nr) - 0.5)
    + 4.0 * (ring(u * 60.0 + t * 0.09, 60.0, 13.0 + nr) - 0.5);
  // der Stoff läuft vor und zurück: wo er umkehrt, liegt er doppelt und leuchtet, und der Saum schwingt mit
  float falte = u * 6.2831853 * 14.0 + t * 0.05 + nr * 2.0 + 5.0 * ring(u * 11.0 + t * 0.017, 11.0, 14.0 + nr);
  float h = y - saum - 4.5 * sin(falte);
  if (h < -4.0) return vec2(0.0);
  float lauf = 1.0 + 1.3 * cos(falte);
  float stoff = u * 46.0 + 1.3 * 46.0 / (6.2831853 * 14.0) * sin(falte);
  float dicht = min(1.45, 0.5 / (0.26 + abs(lauf) * 0.42));
  // Strahlen im Stoff
  float strahl = 0.3 + 0.7 * ring(stoff * 6.0 + t * 0.14, 276.0, 15.0 + nr);
  strahl *= 0.5 + 0.6 * ring(stoff * 19.0 - t * 0.31, 874.0, 16.0 + nr);
  float hoch = (10.0 + 36.0 * strahl) * (0.75 + 0.35 * dicht);
  float s = smoothstep(-3.0, 1.0, h) * exp(-max(h, 0.0) / hoch);
  // hier und da reißt es ab
  float da = smoothstep(0.3, 0.72, ring(u * 5.0 - t * 0.013, 5.0, 17.0 + nr));
  return vec2(s * strahl * dicht * da * (1.0 - 0.35 * nr), h);
}
`;
