// Der gemalte Himmel: Was am Himmel steht, ist gezeichnet (art/himmel/), hier bekommt es Farbe und Bewegung. Wie beim gerechneten Himmel
// (SKY_FS) ist es ein Panorama, das nur mit dem Blickwinkel mitwandert – aber feiner, und von hinten nach vorn geschichtet: Verlauf,
// Sternenband, Sterne, Polarlicht, Mond, Wolken, Stadt, Hügel.
import { GESICHT_H, GESICHT_W, GESICHTER, HOCH, MOND, MOND_X, MOND_Y, RUND } from '../art/himmel/feld';
import type { Himmelsbild } from '../art/himmel';
import { BAYER, HEAD } from './shaders';

const f = (n: number): string => n.toFixed(1);

export const HIMMEL_FS = `${HEAD}
uniform vec2 uRes;    // in Spielpixeln ...
uniform float uScale; // ... so viele Bildpixel hat jeder
uniform float uYaw;
uniform float uLift; // so weit (Spielpixel) hebt sich der Blick
uniform float uTanX;
uniform float uTime;
uniform float uRage;
// Farben der Arena: 0 Zenit, 1 Horizont, 2/3 Polarlicht, 4/5 Mond, 6 Hof, 7 Silhouette
uniform vec3 uSky[8];
uniform float uBlut; // Blutmond: 0 = der Mond ist heil, 1 = er klafft
// > 0: unter dem Horizont steht der Himmel noch einmal, auf dem Kopf – so sieht ihn, wer in eine Pfütze blickt
uniform float uMirror;
uniform sampler2D uBild; // siehe art/himmel/index.ts
out vec4 o;
${BAYER}
const int W = ${RUND};
const int H = ${HOCH};
const int M = ${MOND};
vec4 bild(int x, int y){ return texelFetch(uBild, ivec2(x, y), 0); }
int rund(int x){ return ((x % W) + W) % W; }
float hash(float n, float s){ vec2 p = fract(vec2(n, s) * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
// weiches Rauschen auf einem Ring aus n Feldern
float ring(float x, float n, float s){
  float i = floor(x), q = x - i;
  q = q * q * (3.0 - 2.0 * q);
  return mix(hash(mod(i, n), s), hash(mod(i + 1.0, n), s), q);
}

// Polarlicht: Vorhänge, deren Stoff Falten wirft. u = Ort rundum (0..1), y = Höhe. x = Stärke, y = Höhe über dem Saum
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

void main(){
  vec2 fc = gl_FragCoord.xy / uScale;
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

  // ---- die Hügel mit den Galgen: davor liegt nichts mehr
  if (bau > 127) {
    float ton = float(bau - 128) / 127.0;
    vec3 c = uSky[7] * (0.55 + 0.5 * ton) + (uSky[6] * 0.5 + uSky[1] * 0.35) * max(0.0, ton - 0.45) * 0.42;
    o = vec4(c * dimm, 0.0);
    return;
  }

  // (nur eine schmale Naht zwischen den Farbstufen ist gerastert, sonst sähe man überall ein Schachbrett)
  float naht = 0.5 + (bayer(ivec2(x, yy)) - 0.5) * 0.34;
  float du = float(x) - ${f(MOND_X)};
  du -= float(W) * floor(du / float(W) + 0.5);
  float dv = fy - ${f(MOND_Y)};
  float fern = length(vec2(du, dv));

  // ---- Wolken: zwei Schichten, die verschieden schnell ziehen. Ihre Ränder atmen ein wenig
  int wx = rund(x + int(floor(uTime * 1.9))), bx = rund(x + int(floor(uTime * 0.6)));
  float atem = 0.06 * sin(uTime * 0.13 + float(wx) * 6.2831853 * 5.0 / float(W) + fy * 0.05);
  float wolke = bild(wx, yy + H).r;
  float bank = bild(bx, yy + H).g;
  wolke = clamp(wolke + atem * step(0.02, wolke), 0.0, 1.0);
  // (gemalte Wolken: außen ein dünner Saum, dann gleich dicht)
  float dicht = wolke < 0.08 ? 0.0 : wolke < 0.2 ? 0.4 : wolke < 0.36 ? 0.7 : 0.92;

  vec3 c;
  float glow = 0.0;
  if (bau > 0) {
    // ---- die Stadt im Dunst: zum Fuß hin versinkt sie im Schein des Horizonts
    float ton = float(bau - 1) / 126.0;
    float dunst = exp(-max(fy - 20.0, 0.0) / 26.0);
    c = mix(uSky[7] * 1.25, uSky[1] * 0.62, 0.1 + 0.62 * dunst) * (0.72 + 0.6 * min(ton, 0.45));
    float schein = max(0.0, 1.0 - fern / 420.0);
    c += (uSky[6] * (0.3 + 0.5 * schein) + uSky[2] * 0.03 + uSky[1] * 0.2) * max(0.0, ton - 0.42) * (1.0 - 0.6 * dunst);
    if (P.a > 0.0) {
      // ein fahles Fenster; manches flackert
      float eigen = hash(float(x / 3), 5.0);
      float an = P.a * (eigen > 0.6 ? 0.6 + 0.4 * step(0.35, hash(floor(uTime * 7.0), eigen)) : 1.0);
      c = mix(c, uSky[2] * 0.28 + uSky[4] * vec3(0.95, 0.85, 0.5), an * 0.85);
      glow = 0.12 * an;
    }
    // nur die Bänke der Ferne ziehen auch vor ihr vorbei
    dicht = 0.0;
    bank *= 0.45;
  } else {
    // ---- Verlauf
    // (über den Dächern glimmt es am stärksten: davor steht die Stadt als Schattenriss)
    float g = pow(1.0 - clamp((fy - 24.0) / 118.0, 0.0, 1.0), 2.1);
    g = floor(g * 26.0 + naht) / 26.0;
    c = mix(uSky[0], uSky[1] * 1.4, g);

    bool imMond = fern < ${f(MOND / 2)} && abs(du) < ${f(MOND / 2)};
    vec4 m = vec4(0.0);
    float glut = 0.0;
    if (imMond) {
      ivec2 q = clamp(ivec2(int(floor(du)) + M / 2, int(floor(dv)) + M / 2), ivec2(0), ivec2(M - 1));
      m = bild(q.x, q.y + 2 * H);
      // der Riss frisst sich von innen nach außen
      if (uBlut > m.g) {
        m = bild(q.x + M, q.y + 2 * H);
        glut = m.g;
      }
    }
    if (m.a > 0.5) {
      float s = floor(m.r * 10.0 + naht) / 10.0;
      c = s < 0.45 ? mix(uSky[5] * 0.1 + uSky[6] * 0.08, uSky[5] * 0.8, s / 0.45) : mix(uSky[5] * 0.8, uSky[4] * 1.04, (s - 0.45) / 0.55);
      glow = 0.09 * s * s;
      if (glut > 0.0) {
        float puls = 0.86 + 0.14 * sin(uTime * 2.3 + dv * 0.2);
        float k = floor(glut * 5.0 + naht) / 5.0 * puls;
        c = mix(c * 0.5, uSky[4] * 1.15 + vec3(0.12, 0.42, 0.16) * uSky[4].r * k * k, min(1.0, k * 1.35));
        glow = max(glow, 0.5 * k);
      }
    } else {
      // ---- Sternenband und Sterne
      float band = bild(x, yy + H).b;
      band = floor(band * 6.0 + naht) / 6.0;
      c += (uSky[6] * 0.16 + uSky[1] * 0.1) * band;
      if (P.r > 0.0 && y >= 0) {
        float funkeln = 0.72 + 0.28 * sin(uTime * (1.1 + 2.3 * P.g) + P.g * 900.0);
        vec3 farbe = P.g < 0.62 ? vec3(0.78, 0.86, 1.0) : P.g < 0.85 ? vec3(1.0, 0.78, 0.94) : vec3(1.0, 0.92, 0.74);
        c += farbe * P.r * funkeln * (uSky[4] * 1.2) * smoothstep(20.0, 34.0, fern);
      }

      // ---- Polarlicht
      float u = (float(x) + 0.5) / float(W);
      vec2 a = vorhang(u, fy, 0.0), b = vorhang(u, fy, 1.0);
      float au = a.x + b.x;
      float h = (a.x * a.y + b.x * b.y) / max(au, 0.001);
      // ... und manchmal schreit darin jemand: ein paar Sekunden lang, jedes Mal woanders
      for (int k = 0; k < 2; k++) {
        float runde = uTime / 31.0 + float(k) * 0.5;
        float nr = floor(runde), ph = fract(runde);
        float da = smoothstep(0.2, 0.42, ph) * smoothstep(0.86, 0.62, ph) * step(0.3, hash(nr, 21.0 + float(k)));
        if (da <= 0.0) continue;
        float ort = floor(hash(nr, 23.0 + float(k)) * float(W));
        float gx = float(x) - ort;
        gx -= float(W) * floor(gx / float(W) + 0.5);
        gx += 2.4 * sin(fy * 0.11 + uTime * 0.9) + 1.2 * sin(fy * 0.31 - uTime * 1.7);
        float gy = fy - 68.0 - 5.0 * ph;
        if (abs(gx) >= ${f(GESICHT_W / 2)} || gy < 0.0 || gy >= ${f(GESICHT_H)}) continue;
        int kopf = int(hash(nr, 27.0) * ${f(GESICHTER)});
        float v = bild(2 * M + kopf * ${GESICHT_W} + int(floor(gx + ${f(GESICHT_W / 2)})), 2 * H + int(gy)).r * 2.0 - 1.0;
        au = max(0.0, au * (1.0 + 0.8 * v * da) + 0.22 * v * da);
        h = mix(h, 16.0 + gy * 0.5, 0.5 * da);
      }
      au = floor(min(au, 1.4) * 14.0 + naht) / 14.0;
      vec3 schleier = mix(uSky[2], uSky[3], clamp((h - 4.0) / 34.0 + uRage * 0.5, 0.0, 1.0));
      c += schleier * au * 0.46;
      glow = au * 0.1;

      // ---- Hof des Mondes
      float hof = max(0.0, 1.0 - (fern - 21.0) / 44.0);
      hof = floor(hof * hof * 10.0 + naht) / 10.0;
      c += uSky[6] * hof * 0.62 * (1.0 + 0.35 * uBlut);
    }
  }

  // ---- Bänke in der Ferne: dunkel, von unten glimmt der Horizont herein
  if (bank > 0.02) {
    float k = floor(bank * 4.0 + naht) / 4.0;
    c = mix(c, mix(uSky[7] * 1.4, uSky[1] * 0.5, 0.25 + 0.4 * exp(-fy / 40.0)), k * 0.62);
    glow *= 1.0 - 0.6 * k;
  }
  // ---- Fetzen darüber: dunkel, und wo der Mond sie trifft, leuchten die Ränder
  if (dicht > 0.0) {
    vec2 weit = -vec2(du, dv) / max(fern, 1.0) * 3.0;
    float dort = bild(rund(wx + int(floor(weit.x + 0.5))), clamp(yy + int(floor(weit.y + 0.5)), 0, H - 1) + H).r;
    float nah = exp(-fern / 110.0);
    // die Seite zum Mond hin ist hell, die abgewandte liegt im eigenen Schatten; oben fällt noch etwas Sternenlicht darauf
    float hang = clamp((wolke - dort) * 3.4 + 0.3 - 0.25 * wolke, 0.0, 1.0);
    float licht = floor(hang * 5.0 + naht) / 5.0;
    vec3 tuch = mix(uSky[7] * 1.5 + uSky[1] * 0.07, uSky[6] * 0.42, nah * 0.55);
    tuch += (uSky[6] * 0.62 + uSky[4] * 0.42 * nah) * licht * (0.14 + 0.86 * nah);
    // vor dem Mond schimmert er hindurch
    float deckt = dicht * (1.0 - 0.3 * smoothstep(34.0, 18.0, fern));
    c = mix(c, tuch, deckt);
    glow *= 1.0 - 0.8 * deckt;
  }
  o = vec4(c * dimm, unten ? glow * 0.7 : glow);
}`;

/** Hält das gemalte Bild auf der Grafikkarte. Karten mit gerechnetem Himmel laden nichts davon. */
export class Himmel {
  private tex: WebGLTexture | null = null;
  private bild: Himmelsbild | null = null;

  constructor(private readonly gl: WebGL2RenderingContext) {}

  /** Hat die geladene Karte einen gemalten Himmel? */
  get da(): boolean {
    return this.bild !== null;
  }

  load(b: Himmelsbild | null): void {
    const { gl } = this;
    if (b === this.bild) return;
    this.bild = b;
    if (this.tex) gl.deleteTexture(this.tex);
    this.tex = null;
    if (!b) return;
    this.tex = gl.createTexture()!;
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.tex);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, b.w, b.h, 0, gl.RGBA, gl.UNSIGNED_BYTE, b.d);
    for (const q of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, q, gl.NEAREST);
    for (const q of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, q, gl.CLAMP_TO_EDGE);
  }

  bind(p: { u(name: string): WebGLUniformLocation | null }): void {
    const { gl } = this;
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.tex);
    gl.uniform1i(p.u('uBild'), 0);
  }
}
