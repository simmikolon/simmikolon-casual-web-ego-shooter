// Der Corvin Tower: Glas, das springt und zu Boden klirrt, und der Gong des Aufzugs.
import type { Kit } from '../audio';

/** Eine Scheibe zerspringt: der Knall, dann regnen die Scherben */
export function klirr({ t, out, tone, burst }: Kit, vol: number): void {
  burst('highpass', 3600, 0.6, t, 0.09, 0.5 * vol, out);
  burst('bandpass', 1700, 1.4, t, 0.06, 0.4 * vol, out);
  burst('highpass', 5600, 0.5, t + 0.05, 0.5, 0.16 * vol, out, 8800);
  for (let i = 0; i < 9; i++) {
    const s = t + 0.05 + Math.random() * 0.55,
      f = 2300 + Math.random() * 4200;
    tone('triangle', f, f * 0.94, s, 0.05 + Math.random() * 0.1, 0.07 * vol * (1 - (s - t)), out);
  }
}

/** Ein Schein kommt an */
export function raschelt({ t, out, tone, burst }: Kit): void {
  burst('bandpass', 4200 + Math.random() * 1400, 1.1, t, 0.05, 0.12, out, 6400);
  tone('triangle', 1870 + Math.random() * 240, 2240, t, 0.05, 0.025, out);
}
/** Die Schublade der Kasse springt auf */
export function kassiert({ t, out, tone, burst }: Kit): void {
  burst('bandpass', 1500, 2, t, 0.05, 0.5, out);
  burst('lowpass', 500, 1, t + 0.05, 0.1, 0.5, out);
  for (const [i, f] of [1568, 2093].entries()) {
    tone('triangle', f, f, t + 0.06 + i * 0.07, 0.34, 0.12, out);
    tone('sine', f * 2.01, f * 2.01, t + 0.06 + i * 0.07, 0.2, 0.03, out);
  }
}

/** Der Aufzug ist da */
export function gong({ t, out, tone }: Kit): void {
  for (const [d, f] of [[0, 880], [0.34, 698.5]] as const) {
    tone('sine', f, f, t + d, 0.9, 0.2, out);
    tone('sine', f * 2.01, f * 2.01, t + d, 0.4, 0.05, out);
  }
}

/** Ein Ventil ist getroffen: es pfeift, immer höher */
export function zischt({ t, out, tone, burst }: Kit, vol: number): void {
  burst('highpass', 2400, 0.8, t, 0.4, 0.34 * vol, out, 7000);
  tone('sine', 900, 2600, t, 0.34, 0.07 * vol, out);
}

/** Der Lautsprecher: es knackt, er spricht (so viele Zeichen) – tief, blechern, ohne Worte –, es knackt */
export function funkt({ t, out, tone, burst }: Kit, zeichen: number): void {
  const knack = (s: number): void => {
    burst('highpass', 1800, 0.7, s, 0.05, 0.2, out);
    burst('bandpass', 1500, 1, s + 0.03, 0.22, 0.05, out);
  };
  knack(t);
  const silben = Math.min(26, Math.round(zeichen / 3.4));
  let s = t + 0.28;
  for (let i = 0; i < silben; i++) {
    const d = 0.07 + Math.random() * 0.08,
      // (am Ende des Satzes sinkt die Stimme)
      f = (96 + Math.random() * 26) * (1 - 0.22 * (i / silben));
    tone('sawtooth', f, f * 0.9, s, d, 0.11, out, 0.012);
    burst('bandpass', 620 + Math.random() * 1300, 5, s, d * 1.1, 0.42, out, 500 + Math.random() * 1100);
    if (Math.random() < 0.3) burst('highpass', 3200, 0.8, s + d, 0.04, 0.05, out);
    s += d + 0.018 + (Math.random() < 0.16 ? 0.2 : 0);
  }
  knack(s + 0.08);
}

/** Kristall, an dem eine Kugel vorbeistreicht */
export function zupft({ t, out, tone }: Kit, vol: number): void {
  for (let i = 0; i < 5; i++) {
    const f = 2600 + Math.random() * 3200;
    tone('sine', f, f * 0.99, t + i * 0.03 + Math.random() * 0.03, 0.22, 0.045 * vol, out);
  }
}

/** Die Glocke der Kapelle: tief, unrein, und es dauert, bis sie schweigt */
export function schlaegt({ t, out, tone, burst }: Kit, vol: number): void {
  for (const [f, v, d] of [[82, 0.21, 3.4], [164.6, 0.14, 2.6], [197, 0.1, 2], [247, 0.065, 1.6], [331, 0.07, 1.2], [494, 0.035, 0.8]] as const) tone('sine', f, f * 0.997, t, d, v * vol, out);
  burst('bandpass', 900, 2, t, 0.08, 0.3 * vol, out);
}

/** Walzen laufen, eine nach der anderen rastet ein */
export function walzen({ t, out, tone, burst }: Kit, vol: number): void {
  for (let i = 0; i < 26; i++) burst('bandpass', 1900 + (i % 3) * 300, 6, t + i * 0.045, 0.02, 0.34 * vol, out);
  for (const [i, d] of [0.55, 0.9, 1.25].entries()) tone('square', 520 + i * 130, 520 + i * 130, t + d, 0.07, 0.1 * vol, out), burst('lowpass', 400, 1, t + d, 0.06, 0.6 * vol, out);
}
/** Der Automat zahlt */
export function muenzen({ t, out, tone }: Kit, vol: number): void {
  for (let i = 0; i < 22; i++) {
    const f = 2400 + Math.random() * 2600;
    tone('triangle', f, f * 0.98, t + i * 0.055 + Math.random() * 0.03, 0.07, 0.06 * vol, out);
  }
  for (const [i, f] of [523, 659, 784, 1047].entries()) tone('square', f, f, t + i * 0.09, 0.1, 0.03 * vol, out);
}

/** Ein paar Tonnen Wasser auf einmal */
export function rauscht({ t, out, burst }: Kit, vol: number): void {
  burst('lowpass', 900, 0.6, t, 1.1, 0.7 * vol, out, 180);
  burst('bandpass', 1600, 0.5, t + 0.05, 0.9, 0.24 * vol, out, 500);
}

/** Dampf unter Druck, `dauer` Sekunden lang: erst der Schlag, dann das Fauchen, das langsam abfällt */
export function faucht({ t, out, tone, burst }: Kit, vol: number, dauer: number): void {
  burst('lowpass', 300, 1, t, 0.12, 0.5 * vol, out);
  burst('bandpass', 2600, 0.5, t, dauer * 0.6, 0.34 * vol, out, 1900);
  burst('highpass', 3400, 0.5, t + 0.05, dauer, 0.24 * vol, out, 2200);
  tone('sine', 1650, 1100, t, dauer * 0.8, 0.02 * vol, out, 0.1);
}
/** Strom, der sich einen neuen Weg sucht */
export function knistert({ t, out, tone, burst }: Kit, vol: number): void {
  burst('lowpass', 500, 0.8, t, 0.16, 0.5 * vol, out);
  for (let i = 0; i < 16; i++) burst('highpass', 2600 + Math.random() * 3000, 1, t + Math.random() * 0.7, 0.02 + Math.random() * 0.03, 0.32 * vol, out);
  tone('sawtooth', 100, 92, t, 0.55, 0.09 * vol, out);
  tone('square', 1900, 300, t, 0.12, 0.05 * vol, out);
}
/** Der Alarm der Bank: zwei Töne, viermal */
export function heult({ t, out, tone }: Kit): void {
  for (let i = 0; i < 4; i++) {
    tone('square', 622, 622, t + i * 0.44, 0.2, 0.035, out, 0.01);
    tone('square', 466, 466, t + i * 0.44 + 0.22, 0.2, 0.035, out, 0.01);
    tone('sine', 1244, 1244, t + i * 0.44, 0.2, 0.02, out, 0.01);
  }
}

/** Eine Kette läuft über ihr Rad und greift nicht mehr */
export function rasselt({ t, out, tone, burst }: Kit, vol: number): void {
  for (let i = 0; i < 17; i++) burst('bandpass', 1500 + (i % 4) * 340, 7, t + i * (0.085 - i * 0.0018), 0.035, 0.7 * vol, out);
  tone('sawtooth', 88, 61, t, 1.2, 0.09 * vol, out, 0.05);
}
/** Zwei Tonnen Eisen auf einer Stahlplatte */
export function wummert({ t, out, tone, burst }: Kit, vol: number): void {
  burst('lowpass', 210, 0.9, t, 0.5, 1 * vol, out, 60);
  burst('bandpass', 760, 2.5, t, 0.16, 0.4 * vol, out);
  tone('sine', 74, 32, t, 0.6, 0.4 * vol, out);
  for (const f of [231, 347, 612]) tone('triangle', f, f * 0.99, t, 0.9, 0.035 * vol, out);
}
/** Das Geschütz hat einen gefunden */
export function zielt({ t, out, tone }: Kit, vol: number): void {
  for (let i = 0; i < 5; i++) tone('square', 1480 + i * 90, 1480 + i * 90, t + i * 0.19 - i * i * 0.012, 0.05, 0.075 * vol, out);
}
/** ... ein Schuss daraus */
export function knattert({ t, out, tone, burst }: Kit, vol: number): void {
  burst('bandpass', 1250, 0.9, t, 0.07, 0.5 * vol, out, 500);
  burst('highpass', 3200, 0.7, t, 0.03, 0.22 * vol, out);
  tone('square', 240, 90, t, 0.05, 0.09 * vol, out);
}
/** Das Pult nimmt den Befehl an: Relais fallen, drei Töne hinauf */
export function schaltet({ t, out, tone, burst }: Kit): void {
  for (const d of [0, 0.07, 0.17]) burst('bandpass', 1900, 5, t + d, 0.03, 0.4, out);
  for (const [i, f] of [392, 523, 784].entries()) tone('square', f, f, t + 0.24 + i * 0.11, 0.14, 0.045, out), tone('sine', f * 2, f * 2, t + 0.24 + i * 0.11, 0.2, 0.03, out);
}

/** Die Übertragung läuft: ein Tastenton, der mit ihr steigt */
export function sendet({ t, out, tone }: Kit, k: number): void {
  const f = 330 * 2 ** (k * 1.2);
  for (const [i, m] of [1, 1.5, 1].entries()) tone('square', f * m, f * m, t + i * 0.085, 0.07, 0.12, out), tone('sine', f * m * 2, f * m * 2, t + i * 0.085, 0.08, 0.15, out);
}
/** Eine Anlage fährt ihre Lamellen auf und geht ans Netz */
export function faehrtHoch({ t, out, tone, burst }: Kit, vol: number): void {
  for (let i = 0; i < 8; i++) burst('bandpass', 1300 + i * 90, 6, t + i * 0.045, 0.035, 0.55 * vol, out);
  tone('sawtooth', 62, 186, t + 0.1, 0.9, 0.11 * vol, out, 0.1);
  tone('sine', 220, 880, t + 0.3, 0.7, 0.12 * vol, out, 0.1);
}
/** Die Karte ist da: zwei helle Töne und ein Schnappen */
export function kartenton({ t, out, tone, burst }: Kit): void {
  burst('highpass', 3000, 0.8, t, 0.04, 0.4, out);
  for (const [i, f] of [1047, 1568].entries()) tone('triangle', f, f, t + 0.05 + i * 0.1, 0.24, 0.16, out), tone('square', f, f, t + 0.05 + i * 0.1, 0.07, 0.03, out);
}
/** Klebeband reißt, dann ein Atemzug */
export function befreit({ t, out, tone, burst }: Kit): void {
  burst('bandpass', 2300, 1.2, t, 0.2, 0.7, out, 900);
  burst('bandpass', 1100, 0.8, t + 0.28, 0.5, 0.3, out, 2100);
  for (const [i, f] of [523, 659, 784].entries()) tone('sine', f, f, t + 0.3 + i * 0.1, 0.34, 0.12, out);
}
/** Die Uhr eines anderen läuft ab */
export function bettelt({ t, out, tone, burst }: Kit, vol: number): void {
  tone('triangle', 410, 330, t, 0.28, 0.16 * vol, out, 0.04);
  tone('triangle', 440, 300, t + 0.34, 0.36, 0.16 * vol, out, 0.04);
  burst('bandpass', 900, 2, t, 0.6, 0.22 * vol, out, 600);
}
/** Eine Kamera hat einen im Bild: Sie tickt, immer schneller */
export function tickt({ t, out, tone }: Kit, k: number): void {
  tone('square', 900 + 700 * k, 900 + 700 * k, t, 0.055, 0.22, out);
}
/** Ein Kern entlädt sich */
export function zuendet({ t, out, tone, burst }: Kit, vol: number): void {
  burst('highpass', 2600, 0.8, t, 0.1, 0.5 * vol, out);
  tone('sawtooth', 1300, 180, t, 0.16, 0.12 * vol, out);
}

/** Über der Decke bewegt sich etwas: Es rieselt und knackt, `dauer` Sekunden lang, immer schneller */
export function broeckelt({ t, out, tone, burst }: Kit, vol: number, dauer: number): void {
  burst('highpass', 2800, 0.5, t, dauer, 0.12 * vol, out, 4200);
  for (let i = 0; i < 12; i++) burst('lowpass', 500 + Math.random() * 900, 1.5, t + dauer * (i / 12) ** 0.6, 0.06, 0.55 * vol, out);
  tone('sawtooth', 52, 78, t, dauer, 0.07 * vol, out, 0.2);
}
/** Glas unter Druck: Risse laufen, `dauer` Sekunden lang, immer dichter */
export function knackt({ t, out, tone, burst }: Kit, vol: number, dauer: number): void {
  for (let i = 0; i < 16; i++) {
    const s = t + dauer * (i / 16) ** 0.65,
      f = 2600 + Math.random() * 3000;
    burst('highpass', f, 1.2, s, 0.03, 0.42 * vol, out);
    tone('triangle', f, f * 0.8, s, 0.05, 0.08 * vol, out);
  }
  tone('sine', 190, 320, t, dauer, 0.06 * vol, out, 0.1);
}

/** Die Sprinkler laufen, `dauer` Sekunden lang: ein Rauschen, darin einzelne Tropfen */
export function regnet({ t, out, tone, burst }: Kit, vol: number, dauer: number): void {
  // (ein einzelnes Rauschen fiele zu schnell ab: Es löst sich selbst ab)
  for (let s = 0; s < dauer; s += 1.2) {
    burst('bandpass', 2300, 0.4, t + s, 1.9, 0.13 * vol, out, 2000);
    burst('highpass', 5200, 0.5, t + s + 0.3, 1.7, 0.06 * vol, out);
  }
  for (let i = 0; i < dauer * 7; i++) {
    const f = 900 + Math.random() * 1700;
    tone('sine', f, f * 1.5, t + Math.random() * dauer, 0.03, 0.035 * vol, out);
  }
}
/** Strom im Wasser: ein Brummen, das sich auflädt, `dauer` Sekunden lang, und es knistert immer dichter */
export function spannt({ t, out, tone, burst }: Kit, vol: number, dauer: number): void {
  tone('sawtooth', 70, 210, t, dauer, 0.12 * vol, out, 0.05);
  tone('square', 140, 840, t, dauer, 0.035 * vol, out, 0.1);
  for (let i = 0; i < 22; i++) burst('highpass', 3000 + Math.random() * 3000, 1, t + dauer * (i / 22) ** 0.6, 0.025, 0.3 * vol, out);
}

/** Der Jäger tritt auf: schwer, mit Eisen an den Sohlen */
export function stapft({ t, out, tone, burst }: Kit, vol: number): void {
  tone('sine', 74, 34, t, 0.22, 0.55 * vol, out);
  burst('lowpass', 320, 0.9, t, 0.12, 0.6 * vol, out, 110);
  burst('bandpass', 1900, 3, t + 0.05, 0.05, 0.06 * vol, out);
}
/** ... und er brüllt, aus einer Kehle, die lange nichts gesagt hat */
export function bruellt({ t, out, tone, burst }: Kit, vol: number): void {
  for (const [f, d] of [[96, 0], [101, 0.02], [64, 0.05]] as const) tone('sawtooth', f, f * 0.55, t + d, 0.95, 0.15 * vol, out, 0.08);
  burst('bandpass', 420, 1.4, t, 0.9, 0.55 * vol, out, 210);
  burst('bandpass', 1250, 2.2, t + 0.05, 0.6, 0.2 * vol, out, 700);
}

/** Jemand kriecht durch Blech: Es dröhnt und beult sich, immer näher, bis es nach `dauer` Sekunden nachgibt */
export function droehnt({ t, out, tone, burst }: Kit, vol: number, dauer: number): void {
  for (let i = 0; i < 6; i++) {
    const s = t + dauer * (1 - (1 - i / 6) ** 1.3) * 0.95,
      k = 0.45 + 0.55 * (i / 5),
      f = 96 + (i % 3) * 27;
    tone('triangle', f, f * 0.72, s, 0.24, 0.3 * k * vol, out);
    burst('bandpass', 420 + (i % 2) * 240, 3, s, 0.1, 0.6 * k * vol, out);
  }
  burst('bandpass', 1900, 7, t + dauer * 0.55, dauer * 0.4, 0.12 * vol, out, 3100);
}
/** Ein Gitter oder eine Klappe schlägt auf Blech */
export function scheppert({ t, out, tone, burst }: Kit, vol: number): void {
  for (const [d, k] of [[0, 1], [0.13, 0.55], [0.22, 0.35], [0.29, 0.2]]) {
    burst('bandpass', 2300, 1.6, t + d, 0.07, 0.6 * k * vol, out);
    for (const f of [417, 689, 1130]) tone('triangle', f, f * 0.98, t + d, 0.2, 0.05 * k * vol, out);
  }
}
/** Ein Ventilator läuft an: erst das Relais, dann zieht der Motor hoch */
export function laeuftAn({ t, out, tone, burst }: Kit, vol: number): void {
  burst('bandpass', 1800, 5, t, 0.03, 0.5 * vol, out);
  tone('sawtooth', 34, 128, t + 0.05, 1.5, 0.14 * vol, out, 0.2);
  burst('bandpass', 260, 1.1, t + 0.1, 1.5, 0.3 * vol, out, 760);
}
/** Seine Flügel treffen etwas Weiches */
export function hackt({ t, out, tone, burst }: Kit, vol: number): void {
  burst('lowpass', 620, 0.9, t, 0.1, 0.8 * vol, out, 160);
  burst('bandpass', 2700, 2, t, 0.035, 0.3 * vol, out);
  tone('square', 150, 62, t, 0.08, 0.1 * vol, out);
}
