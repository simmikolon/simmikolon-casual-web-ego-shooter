// Die Tiefsee hinter den Scheiben des Aquariums: oben dringt noch Licht herein und wandert in Schächten, darunter wird es schwarz. Auf dem Grund
// glimmt eine versunkene Stadt, Schwärme ziehen vorbei, Flocken sinken – und alle paar Minuten schwimmt etwas um den Turm herum, das länger ist als
// er breit. Es sieht herein. Gemalt ist es in art/himmel/tiefsee.ts.
import { DICK, GRUND, LANG } from '../../art/himmel/tiefsee';
import { f, KOPF } from './kopf';

/** So viele Zeilen liegt der unterste Rand des Grundes unter dem Horizont */
const TIEFE = 150;

export const TIEFSEE_FS = `${KOPF}
vec4 grund(int x, int y){ return bild(rund(x), clamp(y, 0, ${GRUND - 1})); }

// Flocken: drei Lagen, sie sinken langsam
float flocke(vec2 p){
  float s = 0.0;
  for (int i = 0; i < 3; i++) {
    float g = 21.0 + 12.0 * float(i);
    vec2 q = p + vec2(sin(uTime * 0.23 + float(i) * 2.1 + p.y * 0.03) * 6.0, uTime * (2.0 + 2.6 * float(i)));
    vec2 z = floor(q / g);
    vec2 r = vec2(hash(z.x, z.y * 0.731 + float(i) * 9.0), hash(z.y, z.x * 0.417 + 3.0 + float(i)));
    vec2 o = floor(q - z * g) - floor(r * (g - 2.0));
    if (r.x > 0.4 && o.x == 0.0 && o.y == 0.0) s = max(s, 0.2 + 0.16 * float(i));
  }
  return s;
}
// Ein Schwarm: lauter kleine Fische, alle in eine Richtung, das Ganze eine Linse, die sich streckt und dreht
float schwarm(vec2 p, float n){
  float tempo = (hash(n, 4.0) > 0.5 ? 1.0 : -1.0) * (5.0 + 6.0 * hash(n, 1.0));
  float mx = mod(hash(n, 2.0) * float(W) + uTime * tempo, float(W));
  float my = 10.0 + 60.0 * hash(n, 3.0) + 14.0 * sin(uTime * 0.13 + n * 2.0);
  float dx = p.x - mx;
  dx -= float(W) * floor(dx / float(W) + 0.5);
  float dy = p.y - my;
  float lang = 56.0 + 14.0 * sin(uTime * 0.4 + n), hoch = 15.0 + 6.0 * sin(uTime * 0.31 + n * 4.0);
  float linse = length(vec2(dx / lang, (dy - 5.0 * sin(dx * 0.05 + uTime * 0.6)) / hoch));
  if (linse > 1.0) return 0.0;
  vec2 q = vec2(dx, dy) + vec2(0.0, 1.5 * sin(uTime * 2.0 + dx * 0.2));
  vec2 g = vec2(9.0, 5.0);
  float zl = floor(q.y / g.y);
  q.x += hash(zl, n) * 9.0;
  vec2 z = floor(q / g);
  if (hash(z.x + 50.0, z.y + n) < linse * 0.8 + 0.1) return 0.0;
  vec2 o = floor(q - z * g);
  float v = tempo > 0.0 ? o.x : 6.0 - o.x;
  bool da = (o.y == 2.0 && v >= 1.0 && v <= 5.0) || (o.y == 3.0 && v >= 2.0 && v <= 4.0) || (v == 0.0 && o.y != 2.0 && o.y < 4.0 && o.y > 0.0);
  // (wenden sie, blitzt die Flanke auf)
  return da ? 0.45 + 0.55 * step(0.86, sin(uTime * 1.3 + dx * 0.08 + n)) : 0.0;
}

void main(){
  vec2 fc = gl_FragCoord.xy / uScale;
  fc.y += uLift;
  float ang = uYaw + atan(((fc.x / uRes.x) * 2.0 - 1.0) * uTanX);
  float fx = mod(ang / 6.2831853, 1.0) * float(W);
  int x = int(floor(fx)) % W;
  int y = int(floor((fc.y - uRes.y * 0.5) * 1.1));
  bool unten = uMirror > 0.5 && y < 0;
  if (unten) y = -1 - y;
  float dimm = unten ? 0.8 : 1.0;
  float fy = float(y);
  float naht = 0.5 + (bayer(ivec2(x, y + 512)) - 0.5) * 0.9;
  float glow = 0.0;

  // ---- das Wasser: oben türkis, unten nichts mehr
  float hoch = clamp((fy + 110.0) / 300.0, 0.0, 1.0);
  float schacht = 0.0;
  for (int i = 0; i < 2; i++) {
    float s = float(i);
    float q = (fx + fy * (0.34 + 0.2 * s)) / float(W);
    schacht += pow(ring(q * (38.0 + 30.0 * s) + uTime * (0.05 - 0.09 * s), 38.0 + 30.0 * s, 3.0 + s), 3.0) * (0.6 - 0.2 * s);
  }
  schacht *= smoothstep(-0.05, 0.95, hoch);
  float t = hoch * hoch * 0.72 + schacht * 0.42;
  t = floor(t * 14.0 + naht) / 14.0;
  vec3 c = mix(vec3(0.006, 0.024, 0.052), vec3(0.016, 0.1, 0.18), smoothstep(0.0, 0.3, t));
  c = mix(c, vec3(0.03, 0.27, 0.36), smoothstep(0.22, 0.7, t));
  c = mix(c, vec3(0.24, 0.72, 0.74), smoothstep(0.66, 1.15, t));
  vec3 wasser = c;

  // ---- der Grund
  int gy = y + ${TIEFE};
  if (gy < ${GRUND}) {
    vec4 G = grund(x, gy);
    int art = int(G.b * 255.0 + 0.5);
    if (art > 0) {
      vec3 s = mix(vec3(0.004, 0.014, 0.026), vec3(0.03, 0.12, 0.17), G.r);
      if (art == 2) {
        float an = 0.6 + 0.4 * sin(uTime * 0.7 + floor(fx / 9.0) * 3.1);
        s = vec3(0.5, 1.0, 0.72) * an;
        glow = 0.3 * an * (1.0 - G.g);
      }
      c = mix(s, wasser + vec3(0.004, 0.016, 0.024), G.g * (art == 2 ? 0.7 : 1.0));
    }
  }

  // ---- Schwärme, weit weg
  for (int i = 0; i < 4; i++) {
    float s = schwarm(vec2(fx, fy), float(i) + 1.0);
    if (s > 0.0) c = mix(c, i == 1 ? vec3(0.95, 0.72, 0.3) : vec3(0.5, 0.9, 0.96), s * 0.62);
  }

  // ---- das Tier: einmal herum in 84 Sekunden. Es wellt sich, und kommt es dem Glas näher, wird es größer
  float ort = mod(uTime / 84.0 + 0.1, 1.0) * float(W);
  float gr = 1.0 + 0.3 * sin(uTime * 0.11);
  float du = fx - ort;
  du -= float(W) * floor(du / float(W) + 0.5);
  float laengs = ${f(LANG)} * 0.5 + du / gr;
  float dv = (fy - 20.0 - 22.0 * sin(uTime * 0.083)) / gr - sin(laengs * 0.011 - uTime * 0.9) * 26.0 * (1.0 - laengs / ${f(LANG)});
  int tx = int(floor(laengs)), ty = int(floor(dv + ${f(DICK * 0.5)}));
  if (tx >= 0 && tx < ${LANG} && ty >= 0 && ty < ${DICK}) {
    vec4 B = bild(tx, ${GRUND} + ty);
    int art = int(B.b * 255.0 + 0.5);
    if (B.a > 0.5) {
      vec3 s = mix(vec3(0.004, 0.014, 0.024), vec3(0.2, 0.5, 0.56), B.r);
      s = mix(s, wasser, 0.16);
      // (die Schächte laufen über seinen Rücken)
      s += vec3(0.03, 0.14, 0.16) * schacht * B.r * 1.6;
      if (art == 4) {
        float p = 0.35 + 0.65 * pow(0.5 + 0.5 * sin(uTime * 1.6 - laengs * 0.024 + B.g * 3.0), 2.0);
        s = mix(s, vec3(0.3, 0.95, 1.0) * B.r, p);
        glow = 0.5 * p;
      } else if (art == 5) {
        // das Auge; alle sieben Sekunden blinzelt es
        float lid = abs(dv - 15.0) / 13.0 > 1.0 - smoothstep(0.0, 0.03, 0.035 - abs(fract(uTime / 7.0) - 0.5)) ? 0.0 : 1.0;
        s = mix(s, vec3(1.0, 0.72, 0.22) * B.r, lid);
        glow = 0.65 * B.r * lid;
      }
      c = s;
    }
  }

  c += vec3(0.6, 0.85, 0.9) * flocke(vec2(fx, unten ? -fc.y : fc.y));
  o = vec4(c * dimm, unten ? glow * 0.7 : glow);
}`;
