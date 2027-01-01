// Der Himmel hinter den Fenstern des Corvin Tower: der des Klosterhofs, davor und darunter die Stadt (art/himmel/hochhaus.ts) – mit Verkehr,
// Leuchtreklame, Blaulicht am Fuß des Turms – und davor fällt Schnee.
import { HOEHE, STADT_AB, STEIGUNG, UNTEN } from '../../art/himmel/hochhaus';
import { KLOSTER_FS } from './kloster';
import { f } from './kopf';

const HELFER = `
// im Aufzug steht man noch tiefer als das Bild: so viel steiler geht es hinab, was unter einem liegt, rückt näher
uniform float uSinkt;
vec3 neon(float n){ return n < 0.25 ? vec3(1.0, 0.28, 0.8) : n < 0.5 ? vec3(0.2, 0.85, 1.0) : n < 0.7 ? vec3(0.55, 0.4, 1.0) : n < 0.88 ? vec3(1.0, 0.68, 0.24) : vec3(0.35, 1.0, 0.6); }
// Schnee: drei Lagen, die nächste fällt am schnellsten
float schnee(vec2 p){
  float s = 0.0;
  for (int i = 0; i < 3; i++) {
    float g = 17.0 + 13.0 * float(i);
    vec2 q = p + vec2(sin(uTime * 0.5 + float(i) * 2.0 + p.y * 0.02) * 5.0 + uTime * (3.0 + 4.0 * float(i)), uTime * (16.0 + 22.0 * float(i)));
    vec2 z = floor(q / g);
    vec2 r = vec2(hash(z.x, z.y * 0.731 + float(i) * 9.0), hash(z.y, z.x * 0.417 + 3.0 + float(i)));
    vec2 o = floor(q - z * g) - floor(r * (g - 3.0));
    float breit = i == 2 ? 2.0 : 1.0;
    if (r.x > 0.35 && o.x >= 0.0 && o.y >= 0.0 && o.x < breit && o.y < breit) s = max(s, 0.34 + 0.2 * float(i));
  }
  return s;
}
void main(){`;

const STADT = `  // ---- die Stadt
  float neben = atan(((fc.x / uRes.x) * 2.0 - 1.0) * uTanX);
  float steil = (fc.y - uRes.y * 0.5) / (uRes.x * 0.5 / uTanX) * cos(neben);
  if (unten) steil = -steil;
  if (steil < 0.0) steil *= uSinkt;
  float flocken = schnee(vec2(ang * ${f(STEIGUNG)}, unten ? -fc.y : fc.y));
  int zeile = int(floor(steil * ${f(STEIGUNG)})) + ${UNTEN};
  vec4 S = bild(x, ${STADT_AB} + clamp(zeile, 0, ${HOEHE - 1}));
  int art = zeile >= ${HOEHE} ? 0 : int(S.b * 255.0 + 0.5);
  if (art > 0) {
    float an = S.a * 255.0;
    vec3 warm = vec3(1.0, 0.62, 0.28);
    vec3 s = vec3(0.0);
    float hell = 0.0;
    if (art == 1) s = mix(vec3(0.012, 0.014, 0.03), vec3(0.1, 0.105, 0.17), S.r) + warm * S.a * 0.13;
    else if (art == 2) {
      vec3 w = S.a < 0.5 ? vec3(1.0, 0.72, 0.36) : S.a < 0.8 ? vec3(1.0, 0.9, 0.68) : vec3(0.55, 0.85, 1.0);
      float lebt = S.a > 0.97 ? 0.5 + 0.5 * step(0.4, hash(floor(uTime * 5.0), S.a)) : 1.0;
      s = w * S.r * 0.95 * lebt;
      hell = 0.16 * S.r * lebt;
    } else if (art == 3) s = mix(vec3(0.02, 0.025, 0.05), vec3(0.2, 0.235, 0.36), S.r);
    else if (art == 4) s = an > 150.0 ? mix(vec3(0.05, 0.055, 0.09), vec3(0.46, 0.36, 0.28), S.r * S.r) : an > 30.0 ? vec3(0.4, 0.34, 0.26) : warm * S.r * S.r * 0.4 + vec3(0.016, 0.016, 0.026);
    else if (art < 7) {
      // Verkehr: die einen kommen mit weißen Scheinwerfern, die anderen zeigen ihre Rücklichter
      s = warm * S.r * S.r * 0.34 + vec3(0.016, 0.016, 0.026);
      float dir = art == 5 ? 1.0 : -1.0;
      float ort = fract((an / 4.0 + dir * uTime * 9.0) / 16.0);
      float nr = floor((an / 4.0 + dir * uTime * 9.0) / 16.0);
      if (ort < 0.2 && hash(mod(nr, 4.0), dir + 2.0) > 0.25) {
        s += (art == 5 ? vec3(1.0, 0.95, 0.8) : vec3(1.0, 0.36, 0.14)) * 0.9;
        hell = 0.2;
      }
    } else if (art == 7) {
      s = neon(S.a) * S.r;
      hell = 0.3;
    } else {
      float takt = fract(uTime * 1.7 + S.a * 3.0);
      float an2 = takt < 0.12 || (takt > 0.2 && takt < 0.32) ? 1.0 : 0.12;
      s = mix(vec3(0.15, 0.35, 1.0), vec3(0.8, 0.9, 1.0), an2 * 0.35) * an2;
      hell = 0.7 * an2;
    }
    // in der Ferne versinkt sie im Dunst, den sie selbst von unten beleuchtet
    vec3 dunst = uSky[1] * 0.72 + vec3(0.035, 0.022, 0.03);
    float fern = S.g * (art == 2 || art == 7 ? 0.62 : 0.86);
    s = mix(s, dunst, fern);
    o = vec4((s + vec3(0.75, 0.82, 1.0) * flocken * 0.8) * dimm, unten ? hell * 0.7 : hell * (1.0 - 0.5 * fern));
    return;
  }

  // ---- die Hügel`;

export const STADT_FS = KLOSTER_FS.replace('void main(){', HELFER)
  .replace('  // ---- die Hügel', STADT)
  .replace('  o = vec4(c * dimm, unten ? glow * 0.7 : glow);\n}', '  c += vec3(0.75, 0.82, 1.0) * flocken * 0.7;\n  o = vec4(c * dimm, unten ? glow * 0.7 : glow);\n}');
