// Der Himmel über der Glutkrypta, von hinten nach vorn: Verlauf, Sterne, Mond mit Trümmerband, das brennende Land hinter dem Krater, Aschewolken mit
// Wetterleuchten, Totenstadt, Rauchsäulen, Kraterrand mit den steinernen Königen, Scheiterhaufen, Funken.
// Was wo im Bild liegt, steht in art/himmel/krypta/index.ts.
import { FEUER, GESICHT_H, GESICHT_W, GESICHTER, MOND_H, MOND_R, MOND_W, MOND_Y } from '../../art/himmel/krypta/masse';
import { f, KOPF, ORT } from './kopf';

/** Hier dürfen Gesichter erscheinen: wo kein König davorsteht, und nie neben dem Mond (ein Schädel genügt) */
const FREI = [64, 580, 850, 1420];

export const KRYPTA_FS = `${KOPF}
const int MW = ${MOND_W};
const int MH = ${MOND_H};
const vec4 FEUER[${FEUER.length}] = vec4[${FEUER.length}](${FEUER.map((q) => `vec4(${q.map((v) => v.toFixed(2)).join(', ')})`).join(', ')});
const float FREI[${FREI.length}] = float[${FREI.length}](${FREI.map(f).join(', ')});

int zeile(int y){ return ((y % H) + H) % H; }
float asche(int x, int y){ return bild(rund(x), clamp(y, 0, H - 1) + H).r; }
float qualm(int x, int y){ return bild(rund(x), zeile(y) + H).g; }
float flammen(int x, int y){ return bild(rund(x), zeile(y) + H).b; }
/** Farbe des Feuers: k = 0 (Spitze) .. 1 (Kern) */
vec3 feuer(float k){ return k < 0.5 ? mix(uSky[3] * 0.62, uSky[2], k * 2.0) : mix(uSky[2], uSky[2] * 0.55 + uSky[4] * 0.75, k * 2.0 - 1.0); }

void main(){
${ORT}
  float dv = fy - ${f(MOND_Y)};
  float fern = length(vec2(du, dv));
  // Flammen und Rauch laufen in zwölf Bildern je Sekunde, wie die gezeichneten Feuer der Krypta
  float takt = floor(uTime * 12.0) / 12.0;
  // Asche ist grau und kühl: das einzige hier, was nicht nach Feuer aussieht
  vec3 grau = uSky[5] * vec3(0.8, 0.86, 1.12);
  vec3 c;
  float glow = 0.0;
  bool vorn = bau > 127;
  int licht = int(P.a * 255.0 + 0.5);

  if (bau > 0) {
    float ton = vorn ? float(bau - 128) / 127.0 : float(bau - 1) / 126.0;
    float hoch = clamp((fy - 36.0) / 76.0, 0.0, 1.0);
    if (vorn) {
      // ---- der Kraterrand: oben fällt Mondlicht auf den Stein, unten der Schein des Glutsees, von hinten umglüht ihn der Brand
      float hell = 0.2 * ton + 0.48 * ton * ton;
      c = uSky[7] * 0.45 + grau * hell * (0.12 + 0.6 * hoch) + (uSky[2] * 0.3 + uSky[6] * 0.25) * hell * (1.0 - 0.8 * hoch) * smoothstep(24.0, 44.0, fy);
      c += mix(uSky[2] * 0.2 + uSky[1] * 0.35, uSky[6] * 0.3 + grau * 0.12, hoch) * max(0.0, ton - 0.5) * 0.6;
    } else {
      // ---- die Totenstadt im Rauch: zum Fuß hin versinkt sie im Feuerschein
      float dunst = exp(-max(fy - 34.0, 0.0) / 24.0);
      c = mix(uSky[7] * 1.5 + grau * 0.05, uSky[1] * 0.75, 0.16 + 0.6 * dunst) * (0.66 + 0.7 * min(ton, 0.45));
      c += (uSky[2] * 0.22 + uSky[6] * 0.12) * max(0.0, ton - 0.42) * (1.0 - 0.45 * hoch);
    }
    if (licht > 127) {
      // die Augen der Könige: im Blutmond glimmen sie auf
      float k = smoothstep(0.25, 0.8, uBlut) * (0.82 + 0.18 * sin(uTime * 2.1 + floor(float(x) / 24.0)));
      c = mix(c, uSky[4] * 1.1 + vec3(0.1, 0.42, 0.16) * uSky[4].r, k);
      glow = 0.42 * k;
    } else if (licht > 0) {
      float k = P.a * 2.0 * (0.7 + 0.3 * step(0.3, hash(floor(uTime * 7.0), float(x / 3))));
      c = mix(c, feuer(0.72), k * 0.8);
      glow = 0.14 * k;
    }
  } else {
    // ---- Verlauf: über dem Rand glimmt es, der Zenit ist schwarz
    float g = pow(1.0 - clamp((fy - 34.0) / 104.0, 0.0, 1.0), 2.3);
    g = floor(g * 24.0 + naht) / 24.0;
    c = mix(uSky[0], uSky[1] * 1.05, g);

    // ---- Mond und Trümmer
    ivec2 q = ivec2(int(floor(du)) + MW / 2, int(floor(dv)) + MH / 2);
    vec4 m = q.x >= 0 && q.y >= 0 && q.x < MW && q.y < MH ? bild(q.x, q.y + 2 * H) : vec4(0.0);
    bool auf = uBlut > m.a;
    float stein = auf ? m.g : m.r;
    if (stein > 0.0) {
      float s = floor(stein * 12.0 + naht) / 12.0;
      c = s < 0.45 ? mix(uSky[0] + uSky[6] * 0.05, uSky[5] * 0.62, s / 0.45) : mix(uSky[5] * 0.62, uSky[4] * 0.92, (s - 0.45) / 0.55);
      // von unten fällt der Brand auf ihn
      c += uSky[6] * 0.22 * smoothstep(20.0, -${f(MOND_R)}, dv) * (0.3 + s);
      glow = 0.05 * s * s;
      if (auf && m.b > 0.0) {
        // Glut: in den Rinnen fließt sie abwärts
        float fluss = fern < ${f(MOND_R + 12)} ? 0.16 * (flammen(x, y + int(floor(takt * 14.0))) - 0.5) : 0.0;
        float k = floor(clamp(m.b + fluss, 0.0, 1.0) * 6.0 + naht) / 6.0 * (0.88 + 0.12 * sin(uTime * 1.9 + dv * 0.12));
        c = mix(c * 0.5, uSky[4] * 0.98 + vec3(0.05, 0.34, 0.06) * uSky[4].r * k * k, min(1.0, k * 1.35));
        glow = max(glow, 0.2 * k);
      }
    } else {
      if (P.r > 0.0) c += mix(vec3(0.8, 0.86, 1.0), vec3(1.0, 0.86, 0.7), P.g) * P.r * (0.7 + 0.3 * sin(uTime * (1.0 + 2.0 * P.g) + P.g * 900.0)) * uSky[4] * smoothstep(48.0, 90.0, fy);
      float hof = max(0.0, 1.0 - (fern - ${f(MOND_R - 1)}) / 40.0);
      hof = floor(hof * hof * 9.0 + naht) / 9.0;
      c += (uSky[6] * 0.34 + grau * 0.1) * hof * (1.0 + 0.4 * uBlut);
    }

    // ---- hinter dem Krater brennt das Land: Zungen, die nach oben lecken und abreißen
    float u = (float(x) + 0.5) / float(W);
    // (im Rausch schlägt der Brand überall hoch)
    float wo = min(1.2, smoothstep(0.34, 0.74, ring(u * 7.0 - uTime * 0.006, 7.0, 31.0)) + 0.55 * uRage);
    float saum = 38.0 + 9.0 * ring(u * 12.0, 12.0, 32.0);
    float rauf = (fy - saum) / (13.0 + 30.0 * wo * (0.5 + 0.5 * ring(u * 40.0 + takt * 0.22, 40.0, 33.0)));
    if (rauf < 1.0) {
      int wieg = int(floor(2.5 * sin(fy * 0.13 - takt * 2.2 + float(x) * 0.05)));
      float n = 0.6 * flammen(x + wieg, y - int(floor(takt * 26.0))) + 0.4 * flammen(x * 2 + 77, y - int(floor(takt * 41.0)));
      float k = clamp((n * 1.5 - 0.12 - rauf * 0.85) * (0.35 + 0.65 * wo), 0.0, 1.0);
      k = floor(k * 6.0 + naht) / 6.0;
      c += feuer(k * 0.62) * k * 0.62;
      glow = max(glow, 0.14 * k);
    }

    // ---- Aschewolken, darin manchmal ein Gesicht
    int wx = x + int(floor(uTime * 1.3));
    float wolke = asche(wx, yy);
    float unterm = asche(wx, yy - 3), neben = asche(wx - 3, yy);
    // der Mond brennt sich ein Loch hinein
    float frei = stein > 0.0 && fern > ${f(MOND_R)} ? 0.4 : 1.0 - 0.8 * smoothstep(${f(MOND_R + 30)}, ${f(MOND_R - 10)}, fern);
    float praeg = 0.0;
    {
      float runde = uTime / 37.0, nr = floor(runde), ph = fract(runde);
      float da = smoothstep(0.25, 0.45, ph) * smoothstep(0.85, 0.66, ph) * step(0.25, hash(nr, 41.0));
      if (da > 0.0) {
        float gx = float(x) - FREI[min(int(hash(nr, 43.0) * ${f(FREI.length)}), ${FREI.length - 1})];
        gx -= float(W) * floor(gx / float(W) + 0.5);
        gx += 1.6 * sin(fy * 0.12 + uTime * 0.7) + 6.0 * ph;
        float gy = fy - 52.0 - 4.0 * ph;
        if (abs(gx) < ${f(GESICHT_W / 2)} && gy >= 0.0 && gy < ${f(GESICHT_H)}) {
          int kopf = int(hash(nr, 47.0) * ${f(GESICHTER)});
          praeg = (bild(MW + kopf * ${GESICHT_W} + int(floor(gx + ${f(GESICHT_W / 2)})), 2 * H + int(gy)).r * 2.0 - 1.0) * da;
        }
      }
    }
    // (die Augen und das Maul sind Löcher in der Asche)
    float dicht = clamp((wolke + 0.26 * max(praeg, 0.0)) * (1.0 + 0.9 * min(praeg, 0.0)) * frei, 0.0, 1.0);
    dicht = dicht < 0.04 ? 0.0 : dicht < 0.1 ? 0.36 : dicht < 0.18 ? 0.66 : 0.92;
    if (dicht > 0.0) {
      // der Bauch glüht vom Brand, der Rücken ist grau, Falten bleiben schwarz
      float bauch = clamp((wolke - unterm) * 4.6 + 0.08, 0.0, 1.0) * exp(-max(fy - 46.0, 0.0) / 40.0);
      float ruecken = clamp((unterm - wolke) * 3.0 + (neben - wolke) * 2.3 + 0.35 * wolke + 0.14, 0.0, 1.0);
      bauch = floor(bauch * 6.0 + naht) / 6.0;
      ruecken = floor(ruecken * 6.0 + naht) / 6.0;
      float nah = exp(-max(fern - ${f(MOND_R)}, 0.0) / 60.0);
      vec3 tuch = uSky[7] * 0.7 + grau * (0.035 + (0.19 + 0.2 * nah) * ruecken) + (uSky[1] * 0.5 + uSky[2] * 0.3) * bauch;
      if (praeg > 0.0) tuch = tuch * (1.0 + 0.6 * praeg) + grau * 0.12 * praeg;
      c = mix(c, tuch, dicht);
      glow *= 1.0 - 0.85 * dicht;
    }
    if (praeg < -0.4) c = mix(c, uSky[1] * 0.42 + uSky[2] * 0.05, min(1.0, -praeg * 1.1) * 0.8);

    // ---- Wetterleuchten: selten, kurz und fahl, tief in der Asche
    {
      float runde = uTime / 13.0, nr = floor(runde), s = fract(runde) * 13.0;
      float schlag = hash(nr, 51.0) < 0.62 ? max(exp(-s * 9.0), 0.7 * step(0.22, s) * exp(-(s - 0.22) * 6.0)) : 0.0;
      if (schlag > 0.02) {
        float bx = float(x) - floor(hash(nr, 53.0) * float(W));
        bx -= float(W) * floor(bx / float(W) + 0.5);
        float by = fy - 66.0;
        // der Blitz selbst: ein Zickzack aus zwei Rauschlagen
        float zack = 15.0 * (ring(fy * 0.09 + nr * 7.0, 999.0, 55.0) - 0.5) + 6.0 * (ring(fy * 0.35 + nr * 5.0, 999.0, 56.0) - 0.5);
        float ast = step(abs(bx - zack), 0.8) * step(-8.0, by) * step(by, 52.0);
        float hof = exp(-(bx * bx) / 2200.0 - (by - 26.0) * (by - 26.0) / 900.0) * (0.25 + 0.75 * wolke);
        vec3 fahl = (grau * 0.6 + vec3(0.1, 0.08, 0.26) * uSky[4].b) * schlag;
        c += fahl * (0.42 * floor(hof * 6.0 + naht) / 6.0 + 1.1 * ast * step(0.3, schlag));
      }
    }
  }

  // ---- Rauchsäulen und Scheiterhaufen
  for (int k = 0; k < ${FEUER.length}; k++) {
    vec4 F = FEUER[k];
    float dx = float(x) - F.x;
    dx -= float(W) * floor(dx / float(W) + 0.5);
    float hh = fy - F.y;
    if (hh < -2.0 || abs(dx) > 90.0) continue;
    if (!vorn && F.w > 0.0) {
      // der Rauch neigt sich mit dem Wind und wird nach oben breiter
      float mitte = -0.0042 * hh * hh - 0.1 * hh + 3.0 * sin(hh * 0.07 - uTime * 0.4 + F.x) * min(1.0, hh / 30.0);
      float breit = F.z * 0.55 + hh * (0.16 + 0.1 * F.w);
      float d = abs(dx - mitte) / breit;
      if (d < 2.0) {
        int qy = y - int(floor(takt * 9.0));
        float n = qualm(int(floor(dx - mitte)) + int(F.x), qy);
        float tief = (1.3 - d) + (n - 0.34) * 2.1;
        float dichte = clamp(tief, 0.0, 1.0) * F.w * smoothstep(-2.0, 10.0, hh) * smoothstep(100.0, 40.0, hh);
        dichte = dichte < 0.12 ? 0.0 : dichte < 0.3 ? 0.4 : dichte < 0.5 ? 0.66 : 0.86;
        float hang = clamp((n - qualm(int(floor(dx - mitte)) + int(F.x), qy - 2)) * 2.4 + 0.3, 0.0, 1.0);
        vec3 tuch = uSky[7] * 0.8 + grau * (0.04 + 0.24 * floor(hang * 5.0 + naht) / 5.0) + (uSky[2] * 0.34 + uSky[1] * 0.4) * exp(-hh / 15.0) * (0.35 + 0.65 * hang);
        c = mix(c, tuch, dichte);
        glow *= 1.0 - 0.8 * dichte;
      }
    }
    // die Flamme: ein Kegel, an dem das Muster frisst
    float hoch = F.z < 20.0 ? 16.0 + F.z * 1.6 : 22.0;
    if (hh < hoch) {
      float weg = abs(dx + 1.5 * sin(hh * 0.3 - takt * 5.0)) / (F.z * (1.0 - 0.6 * max(hh, 0.0) / hoch) * min(1.0, 0.55 + (hh + 2.0) * 0.12));
      float n = 0.7 * flammen(x * (F.z < 20.0 ? 3 : 2) + k * 91, y - int(floor(takt * 38.0))) + 0.3 * flammen(x + k * 37, y - int(floor(takt * 24.0)));
      float h = clamp(2.3 * n - 0.34 - weg * weg * 0.5 - max(hh, 0.0) / hoch * 0.95, 0.0, 1.0);
      h = floor(h * 6.0 + naht) / 6.0;
      if (h > 0.16) {
        // davor steht der Gefesselte als Schatten
        float deckt = vorn ? 0.16 : 0.9;
        c = mix(c, feuer(h * 0.86) * (0.5 + 0.4 * h), deckt);
        glow = max(glow, 0.2 * h * deckt);
      }
    }
  }

  // ---- ein paar Funken steigen über den Rand und verglühen
  if (fy > 38.0 && !vorn) {
    float spalte = float(x);
    float steigt = fy - uTime * (5.0 + 9.0 * hash(spalte, 61.0)) + 3.0 * sin(uTime * 0.8 + spalte);
    float eigen = hash(spalte, floor(steigt / 40.0) + 63.0);
    if (eigen > 0.984 && mod(steigt, 40.0) < 1.0) {
      float k = clamp(1.3 - fy / 92.0, 0.0, 1.0);
      c += feuer(0.5) * k;
      glow = max(glow, 0.22 * k);
    }
  }
  o = vec4(c * dimm, unten ? glow * 0.7 : glow);
}`;
