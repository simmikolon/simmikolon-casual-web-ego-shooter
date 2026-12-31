// Der Himmel über dem Rabenstein, von hinten nach vorn: der schweflige Streif am Horizont, die Gewitterdecke, die sich um das Auge des Sturms
// dreht, im Auge der Mond als Regenbogenhaut, Regenschleier, das Moor mit Burg und Mühlen, dahinter der Henker, vorn die Hochgerichte.
// Wo es blitzt, sagt das Spiel (uBlitz: Stärke, laufende Nummer); dazwischen wetterleuchtet es von selbst.
// Was wo im Bild liegt, steht in art/himmel/rabenstein/index.ts.
import { AUGE_Y, HENKER_H, HENKER_W, HENKER_X, HENKER_Y, IRIS, IRIS_R, LID_OBEN, LID_UNTEN, SPALT, WIRBEL_R, WIRBEL_STAUCH, WIRBEL_ZEILEN } from '../../art/himmel/rabenstein/masse';
import { f, KOPF, ORT } from './kopf';

export const RABENSTEIN_FS = `${KOPF}
uniform vec2 uBlitz; // Blitz: wie hell der Himmel davon ist (0..1), der wievielte es ist

float decke(int x, int y){ return bild(rund(x), clamp(y, 0, H - 1) + H).r; }
// a in Runden (0..1), v = Logarithmus des Abstands
float wirbel(float a, float v){ return bild(rund(int(floor(a * float(W)))), clamp(int(v * ${f(WIRBEL_ZEILEN)}), 0, H - 1) + H).g; }

void main(){
${ORT}
  float dv = fy - ${f(AUGE_Y)};
  bool vorn = bau > 127;
  // Regen und Stein sind kaltes Blaugrau, was leuchtet, ist Schwefel
  vec3 grau = uSky[2];
  vec3 c;
  float glow = 0.0;

  // ---- der Blitz: der des Spiels, sonst ein eigener, fern und schwächer
  float runde = uTime / 9.0, nr = floor(runde), s = fract(runde) * 9.0;
  float fernes = hash(nr, 51.0) < 0.75 ? 0.55 * max(exp(-s * 9.0), 0.8 * step(0.24, s) * exp(-(s - 0.24) * 5.0)) : 0.0;
  bool eigener = fernes > uBlitz.x;
  float blitz = eigener ? fernes : uBlitz.x;
  float bnr = eigener ? nr + 500.0 : uBlitz.y;
  vec3 fahl = grau * 0.9 + uSky[4] * 0.24;

  if (vorn) {
    // ---- die Hügel mit den Hochgerichten: schwarz, nur an den Kanten Licht – im Blitz stehen sie als Schattenriss
    float ton = float(bau - 128) / 127.0;
    c = uSky[7] * (0.5 + 0.55 * ton) + (uSky[6] * 0.3 + uSky[1] * 0.4) * max(0.0, ton - 0.45) * 0.5;
    c += fahl * blitz * max(0.0, ton - 0.4) * 0.8;
    o = vec4(c * dimm, 0.0);
    return;
  }

  // ---- Verlauf: unter der Decke ein schwefliger Streif
  float streif = exp(-max(fy - 30.0, 0.0) / 26.0);
  streif = floor(streif * 18.0 + naht) / 18.0;
  c = mix(uSky[0] * 1.6 + grau * 0.05, uSky[1] * 1.35, streif);

  // ---- das Auge: alle paar Sekunden blickt es woandershin, und manchmal blinzelt es
  float blick = uTime / 5.5, bn = floor(blick), bt = smoothstep(0.0, 0.05, fract(blick));
  vec2 ziel = mix(vec2(hash(bn - 1.0, 61.0), hash(bn - 1.0, 62.0)), vec2(hash(bn, 61.0), hash(bn, 62.0)), bt);
  vec2 schau = vec2((ziel.x - 0.5) * 46.0, -1.0 - 8.0 * ziel.y);
  float zu = fract(uTime / 19.0 + 0.6) * 19.0;
  float offen = 1.0 - smoothstep(0.0, 0.34, zu) * (1.0 - smoothstep(0.46, 1.1, zu));
  // im Blutmond reißt es weit auf
  offen *= 1.0 + 0.2 * uBlut;
  float q = du / ${f(SPALT)};
  float bogen = pow(max(0.0, 1.0 - q * q), 0.86);
  // (die Lider sind Wolken: ihr Rand franst aus)
  float saum = 2.6 * (ring(du * 0.12 + uTime * 0.35, 999.0, 63.0) - 0.5) + 1.4 * (ring(du * 0.4 - uTime * 0.5, 999.0, 64.0) - 0.5);
  float oben = ${f(LID_OBEN)} * bogen * offen + saum * step(0.05, bogen), unter = ${f(LID_UNTEN)} * bogen * offen - saum * step(0.05, bogen);
  bool loch = abs(q) < 1.0 && dv < oben && dv > -unter;

  if (loch) {
    // ---- darin ist es still: tiefe, kalte Luft, ein paar Sterne, Adern aus Licht, die zum Mond laufen
    vec2 m = vec2(du, dv) - schau;
    float fern = length(m);
    float schatten = smoothstep(0.0, 15.0, oben - dv) * smoothstep(0.0, 7.0, dv + unter) * (1.0 - 0.75 * q * q);
    float hell = floor((0.16 + 0.84 * exp(-max(fern - ${f(IRIS_R)}, 0.0) / 30.0)) * schatten * 12.0 + naht) / 12.0;
    c = uSky[0] * 0.7 + (grau * 0.24 + uSky[6] * 0.22) * hell;
    float ww = atan(m.y, m.x);
    float ader = ring((ww / 6.2831853 + 0.5) * 26.0 + 1.6 * (ring(fern * 0.12, 999.0, 65.0) - 0.5) + 0.7 * (ring(fern * 0.4, 999.0, 66.0) - 0.5), 26.0, 67.0);
    c += (grau * 0.3 + uSky[3] * 0.12 * uBlut) * smoothstep(0.86, 0.97, ader) * schatten * smoothstep(${f(IRIS_R + 46)}, ${f(IRIS_R + 4)}, fern);
    if (hash(float(x) * 1.7, float(y) + 68.0) > 0.988) c += vec3(0.5, 0.56, 0.62) * uSky[4] * schatten;
    ivec2 p = ivec2(floor(m)) + ${IRIS / 2};
    vec4 g = p.x >= 0 && p.y >= 0 && p.x < ${IRIS} && p.y < ${IRIS} ? bild(p.x, p.y + 2 * H) : vec4(0.0);
    if (g.a > 0.5) {
      float t = floor(g.r * 11.0 + naht) / 11.0;
      c = t < 0.45 ? mix(uSky[5] * 0.12, uSky[5] * 0.85, t / 0.45) : mix(uSky[5] * 0.85, uSky[4] * 1.05, (t - 0.45) / 0.55);
      glow = 0.1 * t * t;
      // der Schatten des oberen Lids liegt auch auf ihm
      c *= 0.42 + 0.58 * smoothstep(0.0, 13.0, oben - dv);
      if (uBlut > 0.02 && g.g > 0.0) {
        float k = floor(g.g * smoothstep(0.1, 0.8, uBlut) * 5.0 + naht) / 5.0 * (0.85 + 0.15 * sin(uTime * 2.3 + fern * 0.4));
        c = mix(c * 0.6, uSky[4] * 1.1 + vec3(0.12, 0.4, 0.14) * uSky[4].r * k, min(1.0, k * 1.3));
        glow = max(glow, 0.4 * k);
      }
      // die Pupille atmet; blendet sie ein Blitz, wird sie eng, und im Blutmond ist sie ein Schlitz
      float weit = (9.5 + 0.9 * sin(uTime * 0.7)) * (1.0 - 0.5 * blitz);
      vec2 schlitz = vec2(mix(1.0, 2.7, uBlut), mix(1.0, 0.5, uBlut));
      float pd = length(m * schlitz) - weit;
      if (pd < 1.5) {
        c = mix(c, uSky[0] * 0.25, pd < 0.0 ? 1.0 : 0.6);
        glow *= pd < 0.0 ? 0.0 : 0.4;
      }
      // ein Glanzpunkt
      if (abs(m.x + 8.0) < 1.6 && abs(m.y - 9.0) < 1.6) c += uSky[4] * 0.55;
    }
  } else {
    // ---- Wolken: um das Auge drehen sie sich, weiter draußen ziehen sie
    vec2 e = vec2(du, dv * ${f(WIRBEL_STAUCH)});
    float r = max(length(e), ${f(WIRBEL_R)});
    float v = log(r / ${f(WIRBEL_R)});
    float a = atan(e.y, e.x) / 6.2831853 + 0.24 * v - uTime * 0.0045;
    float weit = smoothstep(210.0, 400.0, r);
    int zug = x + int(floor(uTime * 1.5));
    float w1 = wirbel(a, v), w2 = wirbel(a, v - 0.05), w3 = wirbel(a + 0.006, v);
    float d1 = decke(zug, yy), d2 = decke(zug, yy - 3), d3 = decke(zug - 3, yy);
    float wolke = mix(w1, d1, weit);
    // zum Auge (bzw. nach unten) hin fällt Licht auf den Ballen, auf der anderen Seite liegt er im Schatten
    float hang = clamp(mix((w1 - w2) * 3.2, (d1 - d2) * 4.0, weit) + 0.3 * wolke, 0.0, 1.0);
    float ruecken = clamp(mix((w1 - w3) * 4.0 + (w2 - w1) * 1.6, (d2 - d1) * 2.4 + (d3 - d1) * 2.0, weit) + 0.24, 0.0, 1.0);
    hang = floor(hang * 6.0 + naht) / 6.0;
    ruecken = floor(ruecken * 6.0 + naht) / 6.0;
    // die Decke endet ein Stück über dem Land, unten hängt sie in Fetzen
    float basis = 50.0 + 26.0 * ring(float(x) / float(W) * 13.0, 13.0, 71.0) - 16.0 * wolke;
    float dichte = smoothstep(basis - 9.0, basis + 5.0, fy);
    dichte = dichte < 0.12 ? 0.0 : dichte < 0.4 ? 0.4 : dichte < 0.75 ? 0.75 : 0.98;
    float nah = exp(-max(r - ${f(SPALT)}, 0.0) / 78.0);
    float tief = exp(-max(fy - 48.0, 0.0) / 30.0);
    vec3 tuch = uSky[7] * 0.7 + grau * (0.045 + 0.34 * ruecken * (0.3 + 0.7 * wolke));
    tuch += uSky[1] * hang * tief * 1.25;
    tuch += (uSky[6] * 0.7 + uSky[4] * 0.26) * hang * nah * (0.35 + 0.65 * wolke);
    // Lidrand und Lidfalte
    if (abs(q) < 1.12) {
      float rand = dv > 0.0 ? dv - oben : -dv - unter;
      float kante = exp(-max(rand, 0.0) / 2.6) * smoothstep(1.12, 0.9, abs(q));
      tuch += (uSky[4] * 0.42 + uSky[6] * 0.3) * floor(kante * 5.0 + naht) / 5.0;
      float falte = abs(rand - (dv > 0.0 ? 9.0 + 5.0 * bogen : 7.0));
      tuch *= 1.0 - 0.6 * smoothstep(3.4, 0.6, falte) * smoothstep(1.05, 0.7, abs(q));
    }
    c = mix(c, tuch, dichte);

    // ---- es blitzt: die Decke glüht von innen, und darunter steht der Strahl
    if (blitz > 0.02) {
      float bx = float(x) - floor(hash(bnr, 53.0) * float(W));
      bx -= float(W) * floor(bx / float(W) + 0.5);
      float by = fy - 62.0;
      float zack = 17.0 * (ring(fy * 0.08 + bnr * 7.0, 999.0, 55.0) - 0.5) + 6.0 * (ring(fy * 0.33 + bnr * 5.0, 999.0, 56.0) - 0.5);
      float hof = exp(-(bx * bx) / 9000.0 - by * by / 2600.0);
      float alle = eigener ? 0.0 : 0.5;
      float k = (alle + (1.0 - 0.6 * alle) * hof) * blitz * (0.24 + 0.76 * wolke) * (0.45 + 0.75 * hang);
      c += fahl * floor(k * 9.0 + naht) / 9.0 * 0.75 * (0.25 + 0.75 * dichte);
      // der Streif darunter wird bleich
      c += fahl * 0.28 * blitz * (1.0 - dichte) * (alle + hof);
      float ast = step(abs(bx - zack), 0.9) + 0.6 * step(abs(bx - zack - 0.5 * (70.0 - fy) * step(fy, 70.0) - 4.0 * (ring(fy * 0.4, 999.0, 57.0) - 0.5)), 0.6) * step(52.0, fy);
      if (fy < 84.0) {
        c += (fahl + vec3(0.25)) * min(1.0, ast) * smoothstep(0.12, 0.4, blitz);
        glow = max(glow, 0.5 * min(1.0, ast) * blitz);
      }
    }
  }

  // ---- Regenschleier: bis hinunter auf das Land
  float regen = P.r * smoothstep(96.0, 60.0, fy);
  regen *= 0.75 + 0.5 * hash(float(x), floor((fy + uTime * 70.0 + 40.0 * hash(float(x), 72.0)) / 11.0));
  regen = floor(clamp(regen, 0.0, 1.0) * 6.0 + naht) / 6.0;

  if (bau > 0) {
    // ---- das Moor: im Dunst, zum Fuß hin versinkt es im Schwefel
    float ton = float(bau - 1) / 126.0;
    float dunst = exp(-max(fy - 26.0, 0.0) / 22.0);
    c = mix(uSky[7] * 1.3 + grau * 0.03, uSky[1] * 0.8, 0.08 + 0.6 * dunst) * (0.7 + 0.6 * min(ton, 0.45));
    c += (uSky[6] * 0.3 + uSky[1] * 0.3) * max(0.0, ton - 0.42) * (1.0 - 0.6 * dunst);
    c += fahl * blitz * (0.05 + 0.4 * max(0.0, ton - 0.4));
    if (P.a > 0.0) {
      float an = P.a * (0.7 + 0.3 * step(0.3, hash(floor(uTime * 6.0), float(x / 4))));
      c = mix(c, uSky[3] * 0.9, an * 0.8);
      glow = 0.12 * an;
    }
  }
  c = mix(c, uSky[7] + grau * (0.13 + 0.35 * blitz) + uSky[1] * 0.2 * streif, regen * 0.5);

  // ---- der Henker. Ohne Blitz ist er nur eine dunklere Stelle im Regen
  {
    int hx = x - ${HENKER_X - HENKER_W / 2}, hy = y - ${HENKER_Y};
    if (hx >= 0 && hx < ${HENKER_W} && hy >= 0 && hy < ${HENKER_H}) {
      float steht = uBlut > 0.5 ? 1.0 : step(0.5, hash(blitz > 0.02 ? bnr : nr + 499.0, 73.0));
      vec4 g = bild(${IRIS} + int(steht) * ${HENKER_W} + hx, 2 * H + hy);
      if (g.a > 0.5) {
        float da = max(0.34 + 0.2 * uBlut, smoothstep(0.04, 0.3, blitz) * 0.96);
        float fuss = smoothstep(0.0, 30.0, float(hy));
        vec3 leib = uSky[7] * (0.5 + 0.7 * g.r) + fahl * blitz * smoothstep(0.45, 0.95, g.r) * 0.75 + uSky[1] * 0.3 * (1.0 - fuss);
        c = mix(c, leib, da * (0.55 + 0.45 * fuss));
        glow *= 1.0 - da;
        if (g.g > 0.5) {
          float an = max(max(0.3, uBlut), blitz) * (0.8 + 0.2 * sin(uTime * 1.7));
          c += uSky[3] * an;
          glow = max(glow, 0.3 * an);
        }
      }
    }
  }
  o = vec4(c * dimm, unten ? glow * 0.7 : glow);
}`;
