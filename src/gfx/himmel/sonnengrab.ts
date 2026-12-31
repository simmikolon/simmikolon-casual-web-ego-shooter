// Der Himmel über dem Sonnengrab, von hinten nach vorn: Nebel, Sternenband und Galaxien – um das Loch herum verbogen, denn auch ihr Licht läuft
// krumm –, der Stern, den es gerade frisst, das Schwarze Loch mit seiner Scheibe, davor treibende Trümmer. Er reicht unter den Horizont: zwischen den Inseln
// sieht man in die Tiefe. Zerrt der Sog (uBlitz.x, mechanics/sog.ts), lodert die Scheibe auf, und Strähnen aus Licht laufen ins Loch.
// Was wo im Bild liegt, steht in art/himmel/sonnengrab/index.ts.
import { MOND_X } from '../../art/himmel/feld';
import { AUSSEN, FRATZE, GLUT_H, GLUT_W, INNEN, LOCH_H, LOCH_W, LOCH_Y, OPFER_R, OPFER_X, OPFER_Y, SCHATTEN, SCHIEF, UNTEN } from '../../art/himmel/sonnengrab/masse';
import { f, KOPF } from './kopf';

export const SONNENGRAB_FS = `${KOPF}
uniform vec2 uBlitz; // der Sog: Stärke 0..1, der wievielte

// Zeile im Panorama: über den Rand hinaus spiegelt es sich, dort ist es ohnehin fast dunkel
int zeile(int y){
  y += ${UNTEN};
  if (y < 0) y = -1 - y;
  if (y >= H) y = 2 * H - 1 - y;
  return clamp(y, 0, H - 1);
}
float glut(float a, float r){ return bild(${2 * LOCH_W} + int(floor(fract(a) * ${f(GLUT_W)})), 2 * H + clamp(int(r * ${f(GLUT_H)}), 0, ${GLUT_H - 1})).r; }

// Licht der Scheibe: r = 0 innen .. 1 außen, a = Winkel in Runden; w = Deckkraft
vec4 scheibe(float r, float a, float naht){
  float R = mix(${f(INNEN)}, ${f(AUSSEN)}, r);
  // innen läuft sie schneller als außen. Damit sich ihre Schlieren nicht endlos aufwickeln, laufen zwei Bilder versetzt und lösen sich ab
  float om = 0.16 * pow(R / ${f(INNEN)}, -1.5);
  float p = fract(uTime / 16.0), q = fract(uTime / 16.0 + 0.5);
  float n = mix(glut(a - om * (p - 0.5) * 16.0, r), glut(a + 0.37 - om * (q - 0.5) * 16.0, r), abs(2.0 * p - 1.0));
  float rand = smoothstep(0.0, 0.05, r) * smoothstep(1.0, 0.55, r + 0.35 * (n - 0.5));
  float dicht = clamp(0.1 + 1.25 * n, 0.0, 1.0) * rand;
  // was auf uns zuläuft, ist heller: links lodert sie, rechts verglimmt sie
  float zu = 1.0 + 0.5 * cos(a * 6.2831853) * pow(${f(INNEN)} / R, 0.5);
  float hitze = (0.27 + 0.8 * pow(1.0 - r, 1.7)) * (0.35 + 0.65 * zu * zu) * (0.34 + 0.9 * n) * (1.0 + 0.6 * uBlitz.x);
  hitze = floor(hitze * 11.0 + naht) / 11.0;
  vec3 c = mix(uSky[6] * 0.12 + uSky[0], uSky[6] * 0.8 + uSky[5] * 0.12, smoothstep(0.0, 0.3, hitze));
  c = mix(c, uSky[5] * 1.05, smoothstep(0.24, 0.6, hitze));
  c = mix(c, uSky[4] * 0.98, smoothstep(0.55, 1.05, hitze));
  c += vec3(0.2, 0.24, 0.3) * smoothstep(1.0, 1.7, hitze);
  return vec4(c, clamp(floor(dicht * 1.7 * 8.0 + naht) / 8.0, 0.0, 1.0));
}

void main(){
  vec2 fc = gl_FragCoord.xy / uScale;
  fc.y += uLift;
  float ang = uYaw + atan(((fc.x / uRes.x) * 2.0 - 1.0) * uTanX);
  int x = int(floor(mod(ang / 6.2831853, 1.0) * float(W))) % W;
  int y = int(floor((fc.y - uRes.y * 0.5) * 1.1));
  // im blanken Boden steht er kopf, dazwischen geht er nach unten weiter
  bool unten = uMirror > 0.5 && y < 0;
  if (unten) y = -1 - y;
  float dimm = unten ? 0.9 : 1.0;
  float fy = float(y);
  float naht = 0.5 + (bayer(ivec2(x, y + 512)) - 0.5) * 0.34;
  float du = float(x) - ${f(MOND_X)};
  du -= float(W) * floor(du / float(W) + 0.5);
  float dv = fy - ${f(LOCH_Y)};
  float fern = length(vec2(du, dv));
  float sog = uBlitz.x;
  float glow = 0.0;

  vec4 T = bild(x, H + zeile(y));
  int bau = y < ${-UNTEN} || y >= H - ${UNTEN} ? 0 : int(T.b * 255.0 + 0.5);
  if (bau > 127) {
    // ---- Trümmer vorn: schwarz, nur an den Kanten Licht – auf der Seite des Lochs golden
    float ton = float(bau - 128) / 127.0;
    float nah = exp(-fern / 260.0);
    vec3 c = uSky[7] * (0.6 + 0.6 * ton) + uSky[1] * 0.07 + (uSky[1] * 0.35 + (uSky[5] * 0.75 + uSky[6] * 0.4) * nah * (1.0 + sog)) * max(0.0, ton - 0.42) * 1.1;
    if (T.a > 0.0) {
      float an = T.a * (0.7 + 0.3 * step(0.3, hash(floor(uTime * 6.0), float(x / 4))));
      c = mix(c, uSky[4], an * 0.8);
      glow = 0.12 * an;
    }
    o = vec4(c * dimm, glow);
    return;
  }

  // ---- der Grund: was hinter dem Loch steht, verschiebt es nach außen
  int gx = x, gy = y;
  if (fern < 190.0) {
    float biege = 1.0 - 2100.0 / max(fern * fern, 60.0) * smoothstep(190.0, 120.0, fern);
    gx = rund(int(floor(du * biege + ${f(MOND_X)})));
    gy = int(floor(dv * biege)) + ${LOCH_Y};
  }
  vec4 P = bild(gx, zeile(gy));
  vec4 G = bild(gx, H + zeile(gy));
  // in der Tiefe wird es dunkel
  float tief = smoothstep(-40.0, -170.0, fy);
  float mitte = exp(-abs(fy - 14.0) / 74.0);
  vec3 c = uSky[0] + uSky[1] * 0.42 * floor(mitte * 14.0 + naht) / 14.0;
  float na = floor(P.r * (1.0 + 0.12 * sin(uTime * 0.4 + float(gx) * 0.02)) * 10.0 + naht) / 10.0;
  float nb = floor(P.g * 10.0 + naht) / 10.0;
  float st = 1.0 - 0.82 * floor(P.b * 7.0 + naht) / 7.0;
  c += (uSky[3] * 0.5 + uSky[1] * 0.35) * na * na * 1.25 + uSky[1] * 0.55 * na;
  c += uSky[2] * 0.62 * nb * nb + uSky[2] * 0.16 * nb;
  float l = floor(G.r * 13.0 + naht) / 13.0;
  vec3 gfarb = G.g < 0.4 ? mix(vec3(0.36, 0.5, 0.95), vec3(0.62, 0.6, 0.9), G.g / 0.4) : G.g < 0.6 ? mix(vec3(0.62, 0.6, 0.9), uSky[3] * 1.15 + 0.1, (G.g - 0.4) / 0.1 > 1.0 ? 1.0 : (G.g - 0.4) / 0.1) : mix(vec3(0.85, 0.7, 0.75), uSky[4], (G.g - 0.6) / 0.4);
  c = c * (0.35 + 0.65 * st) + gfarb * l * (0.5 + 0.62 * l) * mix(st, 1.0, smoothstep(0.3, 0.55, G.r));
  // (wo sich alles überlagert, brennt es nicht aus)
  c /= 1.0 + 0.95 * max(0.0, max(c.r, max(c.g, c.b)) - 0.34);
  // Sterne: jeder flackert in seinem Takt; wo das Loch sie verbiegt, werden sie zu Bögen
  if (P.a > 0.0) {
    float h = hash(float(gx), float(gy) + 300.0);
    float fl = 0.72 + 0.28 * sin(uTime * (1.0 + 3.0 * h) + h * 40.0);
    vec3 sf = h < 0.3 ? vec3(0.6, 0.78, 1.0) : h < 0.5 ? uSky[4] : h < 0.62 ? uSky[3] * 1.2 : vec3(0.9, 0.92, 1.0);
    float k = P.a * fl * mix(1.0, st, 0.7);
    c += sf * k;
    glow = 0.32 * smoothstep(0.6, 1.0, P.a) * fl;
  }
  c = mix(c, uSky[0] * 0.55 + uSky[1] * 0.05, tief * 0.92);
  glow *= 1.0 - tief;

  // ---- der Hof um das Loch, im Sog Strähnen, die hineinlaufen
  float hof = exp(-max(fern - ${f(SCHATTEN)}, 0.0) / (64.0 + 40.0 * sog));
  c += (uSky[6] * 0.42 + uSky[5] * 0.06) * floor(hof * 12.0 + naht) / 12.0 * (1.0 + 0.8 * sog);
  if (sog > 0.02 && fern > ${f(SCHATTEN)} && fern < 330.0) {
    float w = atan(dv, du) / 6.2831853 + 0.5 + 0.055 * log(fern);
    float str = ring(w * 280.0, 280.0, 81.0) * ring(log(fern) * 6.0 + uTime * 5.5 + 9.0 * hash(floor(w * 280.0), 82.0), 999.0, 83.0);
    c += mix(uSky[5], uSky[4], 0.4) * floor(smoothstep(0.42, 0.85, str) * sog * 5.0 + naht) / 5.0 * smoothstep(330.0, 130.0, fern) * 0.7;
  }

  // ---- hintere Trümmer: im Dunst
  if (bau > 0) {
    float ton = float(bau - 1) / 126.0;
    c = mix(uSky[7] * 1.4 + uSky[1] * 0.12, c, 0.12) + (uSky[1] * 0.3 + (uSky[5] * 0.45 + uSky[6] * 0.3) * exp(-fern / 200.0)) * max(0.0, ton - 0.4);
    glow = 0.0;
    if (T.a > 0.0) c = mix(c, uSky[4] * 0.8, T.a * 0.6);
  }

  // ---- der Stern, den es frisst: zum Loch hin in die Länge gezogen, sein Gas läuft in einem Faden zur Scheibe
  {
    float sx = du - ${f(OPFER_X)}, sy = fy - ${f(OPFER_Y)};
    float zug = sx > 0.0 ? 1.0 / (1.0 + 0.5 * smoothstep(0.0, 26.0, sx)) : 1.0;
    float sr = length(vec2(sx * zug, sy * (1.0 + 0.012 * max(sx, 0.0))));
    float s = clamp((sx - 8.0) / 122.0, 0.0, 1.0);
    float bahn = mix(${f(OPFER_Y)}, ${f(LOCH_Y)} - 128.0 * ${Math.tan(SCHIEF).toFixed(4)}, s) + 15.0 * sin(s * 3.1416) * (1.0 - 0.4 * s);
    float faden = step(8.0, sx) * step(sx, 131.0) * exp(-pow((fy - bahn) / mix(6.5, 2.2, s), 2.0));
    faden *= 0.5 + 0.75 * ring(s * 11.0 - uTime * (0.7 + 1.6 * sog), 999.0, 84.0);
    faden = floor(faden * 7.0 + naht) / 7.0;
    c += (uSky[5] * 0.9 + uSky[4] * 0.25) * faden;
    glow = max(glow, 0.2 * faden);
    if (sr < ${f(OPFER_R + 26)}) {
      float kranz = exp(-max(sr - ${f(OPFER_R)}, 0.0) / 6.0);
      c += (uSky[5] * 0.6 + uSky[6] * 0.4) * floor(kranz * 8.0 + naht) / 8.0;
      if (sr < ${f(OPFER_R)}) {
        float korn = ring(sx * 0.42 + 3.0 * ring(sy * 0.3 + uTime * 0.2, 999.0, 85.0), 999.0, 86.0) * 0.6 + 0.4 * ring(sy * 0.6 - uTime * 0.3 + sx * 0.2, 999.0, 87.0);
        float t = floor((sqrt(1.0 - pow(sr / ${f(OPFER_R)}, 2.0)) * 0.75 + 0.6 * korn) * 9.0 + naht) / 9.0;
        c = mix(uSky[5] * 0.8, uSky[4] * 1.15, smoothstep(0.3, 1.0, t));
        glow = 0.3 * t;
      }
    }
  }

  // ---- das Schwarze Loch
  ivec2 p = ivec2(int(floor(du)) + ${LOCH_W / 2}, y - ${LOCH_Y - LOCH_H / 2});
  if (p.x >= 0 && p.y >= 0 && p.x < ${LOCH_W} && p.y < ${LOCH_H}) {
    vec4 a = bild(p.x, 2 * H + p.y), b = bild(p.x + ${LOCH_W}, 2 * H + p.y);
    if (a.a > 0.5) {
      c = vec3(0.0);
      glow = 0.0;
      // im Blutmond blickt etwas heraus
      ivec2 g = p - ivec2(${LOCH_W / 2 - FRATZE / 2}, ${LOCH_H / 2 - FRATZE / 2});
      if (uBlut > 0.02 && g.x >= 0 && g.y >= 0 && g.x < ${FRATZE} && g.y < ${FRATZE}) {
        vec4 k = bild(g.x + ${2 * LOCH_W}, g.y + 2 * H + ${GLUT_H});
        if (k.a > 0.5) {
          float da = floor(smoothstep(0.15, 0.95, uBlut) * 6.0 + naht) / 6.0;
          c += (uSky[5] * 0.75 + uSky[6] * 0.5) * k.r * k.r * da;
          float an = k.g * da * (0.8 + 0.2 * sin(uTime * 3.1));
          c += mix(uSky[5], uSky[4] * 1.2, k.g) * an;
          glow = 0.5 * an;
        }
      }
    }
    // der Lichtring: ein dünner Faden, wo das Licht das Loch umrundet hat
    c += uSky[4] * floor(b.a * 6.0 + naht) / 6.0 * (0.75 + 0.5 * sog);
    glow = max(glow, 0.35 * b.a);
    for (int k = 1; k >= 0; k--) {
      vec4 t = k == 1 ? b : a;
      if (t.r <= 0.0) continue;
      vec4 s = scheibe((t.r * 255.0 - 1.0) / 254.0, (t.g * 255.0 * 256.0 + t.b * 255.0) / 65535.0, naht);
      c = mix(c, s.rgb, s.a);
      glow = mix(glow, (0.12 + 0.14 * sog) * smoothstep(0.5, 1.4, dot(s.rgb, vec3(0.45, 0.45, 0.1))), s.a);
    }
  }
  o = vec4(c * dimm, unten ? glow * 0.7 : glow);
}`;
