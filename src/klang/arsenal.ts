// Wie die klassischen Waffen klingen: Pulver, Stahl und Federn. Bei jedem Schuss dasselbe Gerüst – ein harter Knall, darunter ein Schlag in den
// Magen, dahinter der Hall – nur die Größe ändert sich. Dazu alles, was klappert: Magazine, Schlitten, der Vorderschaft, Patronen. Kein
// Pulver kennen nur die Plasmakanone (sie reißt die Luft auf), das Plasmagewehr (es peitscht) und der Laser (er summt, bis er kreischt).
import type { Kit } from '../audio';
import type { WaffenId } from '../game/data/arsenal';

/** `side` −1: die in der linken Hand ist einen Hauch tiefer */
export function knall({ t, out, tone, burst }: Kit, was: Exclude<WaffenId, 'machete'>, side: number): void {
  const p = (1 + (Math.random() - 0.5) * 0.07) * (side < 0 ? 0.93 : 1);
  if (was === 'pistole') {
    burst('highpass', 3000 * p, 0.6, t, 0.02, 0.5, out);
    burst('lowpass', 4200 * p, 0.8, t, 0.09, 0.85, out, 520);
    burst('lowpass', 900 * p, 0.6, t + 0.03, 0.26, 0.26, out, 160);
    tone('sine', 190 * p, 44, t, 0.16, 0.8, out);
    tone('square', 120 * p, 50, t, 0.05, 0.12, out);
    // (der Schlitten kommt zurück)
    burst('bandpass', 3400 * p, 6, t + 0.07, 0.016, 0.16, out);
  } else if (was === 'dumdum') {
    // (dieselbe Pistole, nur mehr Pulver: tiefer, härter, und es klingt länger nach)
    burst('highpass', 2700 * p, 0.6, t, 0.024, 0.58, out);
    burst('lowpass', 3500 * p, 0.8, t, 0.12, 1, out, 380);
    burst('lowpass', 760 * p, 0.6, t + 0.03, 0.34, 0.36, out, 120);
    tone('sine', 160 * p, 36, t, 0.22, 0.95, out);
    tone('square', 98 * p, 42, t, 0.07, 0.16, out);
    burst('bandpass', 3100 * p, 6, t + 0.07, 0.016, 0.16, out);
  } else if (was === 'spreng') {
    // (ein einzelnes, schweres Geschoss: weniger Rauschen, mehr Schlag)
    burst('highpass', 2500 * p, 0.6, t, 0.026, 0.5, out);
    burst('lowpass', 2100 * p, 0.8, t, 0.16, 0.95, out, 190);
    burst('lowpass', 600 * p, 0.6, t + 0.04, 0.4, 0.4, out, 90);
    tone('sine', 150 * p, 32, t, 0.3, 1, out);
    tone('triangle', 420 * p, 120, t, 0.07, 0.22, out);
  } else if (was === 'superschrot') {
    // drei Schläge ineinander, und der Raum bricht darüber zusammen
    for (const d of [0, 0.012, 0.03]) {
      burst('highpass', (1700 - d * 9000) * p, 0.5, t + d, 0.05, 0.5, out);
      burst('lowpass', (2300 - d * 16000) * p, 0.7, t + d, 0.36, 0.95, out, 110);
      tone('sine', (98 - d * 500) * p, 19, t + d, 0.62, 0.95, out);
    }
    tone('square', 54 * p, 22, t, 0.22, 0.28, out);
    burst('lowpass', 460 * p, 0.6, t + 0.07, 1.3, 0.62, out, 48);
    burst('bandpass', 1300 * p, 0.8, t + 0.04, 0.5, 0.3, out, 260);
  } else if (was === 'flinte') {
    burst('highpass', 2200 * p, 0.5, t, 0.03, 0.55, out);
    burst('lowpass', 3000 * p, 0.7, t, 0.2, 1, out, 200);
    burst('lowpass', 700 * p, 0.6, t + 0.05, 0.5, 0.42, out, 90);
    tone('sine', 128 * p, 30, t, 0.34, 1, out);
    tone('square', 76 * p, 34, t, 0.11, 0.2, out);
  } else if (was === 'doppelflinte') {
    // zwei Schläge, so dicht, dass sie einer sind; darunter bebt der Boden, dahinter rollt es nach
    for (const d of [0, 0.014]) {
      burst('highpass', (1900 - d * 9000) * p, 0.5, t + d, 0.04, 0.5, out);
      burst('lowpass', (2600 - d * 20000) * p, 0.7, t + d, 0.26, 0.9, out, 150);
      tone('sine', (112 - d * 700) * p, 24, t + d, 0.46, 0.95, out);
    }
    tone('square', 64 * p, 28, t, 0.15, 0.24, out);
    burst('lowpass', 560 * p, 0.6, t + 0.06, 0.8, 0.5, out, 70);
  } else if (was === 'raketenwerfer') {
    // ein dumpfer Stoß aus dem Rohr, dann zündet der Motor und reißt davon
    burst('lowpass', 1500 * p, 0.7, t, 0.16, 0.9, out, 140);
    tone('sine', 96 * p, 26, t, 0.36, 0.95, out);
    tone('square', 58 * p, 30, t, 0.1, 0.2, out);
    burst('highpass', 1800 * p, 0.6, t + 0.05, 0.1, 0.34, out);
    burst('bandpass', 900 * p, 0.9, t + 0.06, 0.75, 0.6, out, 3400);
    burst('lowpass', 520 * p, 0.7, t + 0.06, 0.9, 0.42, out, 160);
    tone('sawtooth', 130 * p, 420, t + 0.07, 0.5, 0.07, out, 0.06);
  } else if (was === 'granatwerfer') {
    // ein hohler Schlag aus einem kurzen, weiten Rohr: mehr Bauch als Knall
    burst('lowpass', 1100 * p, 1.1, t, 0.13, 0.9, out, 180);
    tone('sine', 175 * p, 46, t, 0.2, 1, out);
    tone('triangle', 330 * p, 92, t, 0.09, 0.3, out);
    burst('bandpass', 560 * p, 3.2, t + 0.008, 0.16, 0.55, out, 260);
    burst('highpass', 2400 * p, 0.7, t, 0.018, 0.22, out);
    burst('lowpass', 420 * p, 0.7, t + 0.05, 0.4, 0.26, out, 90);
  } else if (was === 'gravitation') {
    // derselbe Werfer, aber was da fliegt, ist schwer: Der Schlag sackt ab, und es summt ihm nach
    burst('lowpass', 900 * p, 1.1, t, 0.15, 0.9, out, 120);
    tone('sine', 140 * p, 30, t, 0.32, 1, out);
    tone('triangle', 260 * p, 60, t, 0.12, 0.3, out);
    burst('bandpass', 480 * p, 3.2, t + 0.008, 0.18, 0.5, out, 200);
    for (const f of [311, 329]) tone('sine', f * p, f * 0.5, t + 0.04, 0.5, 0.1, out, 0.05);
  } else if (was === 'plasma') {
    // ein Schlag, darüber etwas Zerreißendes, das in die Tiefe stürzt; dahinter knistert es nach
    burst('highpass', 3600 * p, 0.7, t, 0.03, 0.36, out);
    tone('sine', 210 * p, 34, t, 0.32, 1, out);
    tone('sawtooth', 1150 * p, 92, t, 0.2, 0.2, out);
    tone('square', 620 * p, 58, t + 0.012, 0.16, 0.13, out);
    burst('bandpass', 2600 * p, 1.4, t, 0.3, 0.44, out, 260);
    for (const d of [0.12, 0.17, 0.25]) burst('bandpass', 5200 * p, 7, t + d, 0.014, 0.13, out);
  } else if (was === 'plasmagewehr') {
    // (zehn in der Sekunde: ein Peitschen, das von oben herabfällt, und ein kurzer Stoß darunter)
    burst('highpass', 4200 * p, 0.8, t, 0.014, 0.24, out);
    tone('sawtooth', 1750 * p, 210, t, 0.085, 0.15, out);
    tone('square', 880 * p, 120, t, 0.06, 0.09, out);
    tone('sine', 230 * p, 62, t, 0.1, 0.5, out);
    burst('bandpass', 3000 * p, 1.6, t, 0.1, 0.2, out, 700);
  } else if (was === 'chaingun') {
    // (tiefer und schwerer als die Uzi, dafür fast ohne Hall: Bei zwanzig in der Sekunde würde daraus Brei)
    burst('highpass', 2300 * p, 0.6, t, 0.014, 0.32, out);
    burst('lowpass', 2100 * p, 0.8, t, 0.07, 0.62, out, 300);
    tone('sine', 138 * p, 44, t, 0.085, 0.62, out);
    tone('square', 92 * p, 48, t, 0.03, 0.09, out);
    burst('bandpass', 3300 * p, 6, t + 0.024, 0.01, 0.12, out);
  } else {
    burst('highpass', 2800 * p, 0.7, t, 0.016, 0.34, out);
    burst('lowpass', 3000 * p, 0.8, t, 0.06, 0.52, out, 480);
    tone('sine', 172 * p, 56, t, 0.07, 0.46, out);
    burst('bandpass', 4600 * p, 5, t + 0.03, 0.012, 0.11, out);
  }
}

/** Abgedrückt, und es kommt nichts */
export function klick({ t, out, tone, burst }: Kit): void {
  burst('bandpass', 3800, 7, t, 0.012, 0.3, out);
  tone('square', 900, 700, t, 0.012, 0.04, out);
}

/** Andere Munition in dieselbe Waffe: das eine heraus, das andere hinein, durchgeladen */
export function umgeladen(k: Kit, was: WaffenId): void {
  if (was === 'granatwerfer') {
    schwenkt(k, 0);
    schwenkt({ ...k, t: k.t + 0.2 }, 1);
  } else if (was === 'doppelflinte') {
    klappt(k, 1);
    klappt({ ...k, t: k.t + 0.14 }, 2);
  } else if (was === 'flinte') {
    patrone(k, 2);
    pumpe({ ...k, t: k.t + 0.09 }, 0);
    pumpe({ ...k, t: k.t + 0.21 }, 1);
  } else {
    magazin(k, 1);
    magazin({ ...k, t: k.t + 0.13 }, 2);
  }
}

/** Ein Dum-Dum-Geschoss geht in ihm auf, `vol` = so nah: ein nasser Schlag, dann reißt es */
export function klatscht({ t, out, tone, burst }: Kit, vol: number): void {
  const p = 1 + (Math.random() - 0.5) * 0.14;
  burst('lowpass', 1300 * p, 0.9, t, 0.09, 0.62 * vol, out, 200);
  tone('sine', 150 * p, 52, t, 0.11, 0.5 * vol, out);
  burst('bandpass', 820 * p, 2.4, t + 0.03, 0.14, 0.36 * vol, out, 290);
}

/** Ein Explosionsgeschoss schlägt ein und bleibt stecken, `vol` = so nah: ein dumpfer Schlag, dann zischt es, bis es knallt */
export function steckt({ t, out, tone, burst }: Kit, vol: number): void {
  burst('bandpass', 1100, 1.6, t, 0.04, 0.6 * vol, out, 520);
  tone('sine', 190, 70, t, 0.07, 0.5 * vol, out);
  burst('highpass', 3200, 0.8, t + 0.03, 0.17, 0.26 * vol, out, 7600);
  tone('square', 900, 2300, t + 0.04, 0.15, 0.035 * vol, out, 0.03);
}

/** Ein Magazin: 0 es rutscht heraus, 1 das volle rastet ein, 2 der Schlitten schnappt vor */
export function magazin({ t, out, tone, burst }: Kit, step: 0 | 1 | 2): void {
  if (step === 0) {
    burst('bandpass', 2800, 5, t, 0.018, 0.3, out);
    burst('bandpass', 1300, 1.8, t + 0.03, 0.14, 0.16, out, 2100);
  } else if (step === 1) {
    burst('bandpass', 1500, 1.6, t, 0.05, 0.34, out, 900);
    burst('bandpass', 2300, 4, t + 0.05, 0.02, 0.4, out);
    tone('sine', 180, 90, t + 0.05, 0.06, 0.26, out);
  } else {
    burst('bandpass', 2600, 3, t, 0.02, 0.36, out);
    burst('bandpass', 3600, 5, t + 0.045, 0.018, 0.42, out);
    tone('sine', 240, 120, t + 0.045, 0.05, 0.2, out);
  }
}

/** Eine Plasmazelle: 0 der Riegel geht auf, und der Rest entweicht; 1 die volle fährt hinein und rastet ein; 2 die Kammer lädt sich auf */
export function zelle({ t, out, tone, burst }: Kit, step: 0 | 1 | 2): void {
  if (step === 0) {
    burst('bandpass', 1900, 4, t, 0.026, 0.42, out);
    burst('highpass', 3200, 0.8, t + 0.03, 0.34, 0.2, out, 6800);
    tone('sine', 340, 60, t + 0.02, 0.3, 0.16, out);
  } else if (step === 1) {
    burst('bandpass', 1100, 1.4, t, 0.07, 0.36, out, 700);
    burst('bandpass', 2100, 4, t + 0.07, 0.026, 0.5, out);
    tone('sine', 150, 62, t + 0.07, 0.12, 0.46, out);
  } else {
    tone('sawtooth', 90, 520, t, 0.34, 0.08, out, 0.12);
    tone('sine', 180, 1040, t, 0.36, 0.14, out, 0.14);
    burst('bandpass', 5000, 6, t + 0.34, 0.02, 0.2, out);
  }
}

/** Eine Plasmakugel zerplatzt, `vol` = so nah */
export function zerplatzt({ t, out, tone, burst }: Kit, vol: number): void {
  tone('sine', 170, 32, t, 0.3, 0.7 * vol, out);
  burst('lowpass', 2600, 0.8, t, 0.24, 0.5 * vol, out, 180);
  burst('highpass', 2800, 0.8, t, 0.16, 0.26 * vol, out, 7600);
  tone('sawtooth', 760, 70, t, 0.14, 0.1 * vol, out);
}

/** Ein Bolzen des Plasmagewehrs trifft: ein kurzes Zischen */
export function bolzenTrifft({ t, out, tone, burst }: Kit, vol: number): void {
  burst('highpass', 3400, 0.8, t, 0.06, 0.22 * vol, out, 7000);
  tone('sine', 420, 110, t, 0.07, 0.24 * vol, out);
}

/** Der Laser zündet, `heiss` = so heiß war er noch */
export function zuendet({ t, out, tone, burst }: Kit, heiss: number): void {
  burst('highpass', 2800, 0.7, t, 0.05, 0.3, out);
  tone('sine', 150, 52, t, 0.16, 0.6, out);
  tone('sawtooth', 240 + 200 * heiss, 900 + 500 * heiss, t, 0.12, 0.12, out);
}

/** Solange er brennt: lauter kurze Stücke, die ineinander übergehen. Je heißer, desto höher und schärfer */
export function strahl({ t, out, tone, burst }: Kit, heiss: number): void {
  const f = 92 + 54 * heiss;
  tone('sawtooth', f, f * 1.01, t, 0.2, 0.13, out, 0.05);
  tone('square', f * 2.02, f * 2.03, t, 0.2, 0.04 + 0.02 * heiss, out, 0.05);
  tone('sine', 760 + 820 * heiss, 770 + 840 * heiss, t, 0.2, 0.05 + 0.03 * heiss, out, 0.05);
  burst('bandpass', 2300 + 2200 * heiss, 2.2, t, 0.18, 0.1 + 0.12 * heiss, out);
  burst('lowpass', 260, 0.8, t, 0.18, 0.2, out);
}

/** Er erlischt: Der Ton stürzt ab, und das Maul dampft */
export function erlischt({ t, out, tone, burst }: Kit, heiss: number): void {
  tone('sawtooth', 300 + 300 * heiss, 46, t, 0.22 + 0.2 * heiss, 0.1, out);
  tone('sine', 700 + 700 * heiss, 90, t, 0.24, 0.1, out);
  burst('highpass', 3600, 0.7, t + 0.04, 0.2 + 0.7 * heiss, 0.06 + 0.12 * heiss, out, 6400);
}

/** Ein Kristall: 0 der ausgebrannte springt heraus; 1 der neue fährt in seinen Schacht; 2 der Schädel erwacht */
export function kristall({ t, out, tone, burst }: Kit, step: 0 | 1 | 2): void {
  if (step === 0) {
    burst('bandpass', 1700, 4, t, 0.028, 0.44, out);
    burst('highpass', 3000, 0.8, t + 0.02, 0.26, 0.18, out, 6200);
    tone('triangle', 1480, 1320, t + 0.03, 0.16, 0.1, out);
  } else if (step === 1) {
    for (const [d, f] of [[0, 1900], [0.03, 2540], [0.055, 3180]]) tone('triangle', f, f * 0.98, t + d, 0.2, 0.09, out);
    burst('bandpass', 1200, 1.6, t + 0.05, 0.05, 0.42, out, 700);
    tone('sine', 160, 64, t + 0.06, 0.12, 0.48, out);
  } else {
    tone('sawtooth', 58, 124, t, 0.4, 0.13, out, 0.12);
    tone('sine', 420, 1260, t, 0.36, 0.1, out, 0.14);
    burst('bandpass', 700, 1.4, t + 0.04, 0.34, 0.2, out, 1500);
  }
}

/** Der Motor der Chaingun: `an` – ein Schütz fällt, und er zieht hoch; sonst läuft er aus, `fahrt` = so schnell war er (0..1) */
export function motor({ t, out, tone, burst }: Kit, an: boolean, fahrt: number): void {
  if (an) {
    burst('bandpass', 2400, 5, t, 0.018, 0.34, out);
    tone('sine', 120, 60, t, 0.07, 0.3, out);
    tone('sawtooth', 70 + 260 * fahrt, 340, t, 0.62, 0.075, out, 0.05);
    tone('triangle', 140 + 520 * fahrt, 690, t, 0.62, 0.1, out, 0.05);
    burst('bandpass', 700 + 900 * fahrt, 2, t, 0.6, 0.12, out, 1700);
    return;
  }
  const lang = 1.1 * fahrt + 0.1;
  tone('sawtooth', 330 * fahrt + 30, 42, t, lang, 0.07, out);
  tone('triangle', 680 * fahrt + 60, 84, t, lang, 0.1, out);
  burst('bandpass', 1600 * fahrt + 300, 2, t, lang, 0.1, out, 260);
  // (das Letzte, was man hört: Sie rastet ein)
  burst('bandpass', 2000, 5, t + lang, 0.02, 0.24, out);
}

/** Solange sie läuft, surrt sie: lauter kurze Stücke, die ineinander übergehen (weapons/laeufe.ts) */
export function surrt({ t, out, tone, burst }: Kit): void {
  tone('sawtooth', 340, 336, t, 0.2, 0.045, out, 0.05);
  tone('triangle', 690, 682, t, 0.2, 0.06, out, 0.05);
  burst('bandpass', 1700, 2, t, 0.18, 0.07, out);
}

/** Ein Gurt: 0 der Deckel springt auf, und die leere Kiste fällt; 1 die volle hängt; 2 der Gurt liegt, der Deckel fällt zu */
export function gurt({ t, out, tone, burst }: Kit, step: 0 | 1 | 2): void {
  if (step === 0) {
    burst('bandpass', 2200, 4, t, 0.022, 0.4, out);
    burst('bandpass', 900, 1.6, t + 0.04, 0.12, 0.26, out, 1500);
    burst('bandpass', 1300, 3, t + 0.2, 0.03, 0.3, out);
  } else if (step === 1) {
    burst('bandpass', 1000, 1.6, t, 0.08, 0.42, out, 600);
    burst('bandpass', 1900, 4, t + 0.07, 0.026, 0.5, out);
    tone('sine', 130, 54, t + 0.07, 0.12, 0.5, out);
    // (die Glieder klirren über die Kante)
    for (let i = 0; i < 6; i++) burst('bandpass', 3600 + (i % 3) * 500, 7, t + 0.16 + i * 0.045, 0.014, 0.2, out);
  } else {
    burst('bandpass', 1500, 2.4, t, 0.04, 0.6, out, 800);
    burst('bandpass', 2700, 5, t + 0.012, 0.02, 0.4, out);
    tone('sine', 165, 58, t, 0.11, 0.55, out);
    burst('bandpass', 3000, 5, t + 0.16, 0.02, 0.36, out);
  }
}

/** Die Doppelflinte: 0 er bricht sie auf, und die Hülsen springen heraus; 1 zwei neue rutschen hinein; 2 sie schnappt zu, die Hähne rasten ein */
export function klappt({ t, out, tone, burst }: Kit, step: 0 | 1 | 2): void {
  if (step === 0) {
    burst('bandpass', 1700, 3, t, 0.03, 0.5, out);
    tone('sine', 200, 74, t, 0.08, 0.4, out);
    burst('bandpass', 1000, 1.4, t + 0.05, 0.12, 0.24, out, 1700);
    // (die leeren pfeifen heraus)
    for (const d of [0.22, 0.25]) burst('bandpass', 2400 + d * 1600, 5, t + d, 0.02, 0.3, out);
  } else if (step === 1) {
    for (const d of [0, 0.05]) {
      burst('bandpass', 1300, 1.8, t + d, 0.05, 0.34, out, 800);
      tone('sine', 230 - d * 600, 110, t + d, 0.06, 0.3, out);
    }
  } else {
    burst('bandpass', 1300, 2, t, 0.05, 0.7, out, 700);
    burst('highpass', 2600, 1, t, 0.02, 0.3, out);
    tone('sine', 175, 52, t, 0.13, 0.66, out);
    for (const d of [0.12, 0.17]) burst('bandpass', 3300 + d * 3000, 6, t + d, 0.016, 0.34, out);
  }
}

/** Die Trommel: 0 die Sperre löst, und sie rückt; 1 sie rastet ein */
export function trommel({ t, out, tone, burst }: Kit, step: 0 | 1): void {
  if (step === 0) {
    burst('bandpass', 1900, 4, t, 0.022, 0.4, out);
    for (let i = 1; i < 5; i++) burst('bandpass', 2700 + (i & 1) * 500, 8, t + i * 0.04, 0.012, 0.22, out);
    burst('bandpass', 620, 1.6, t + 0.02, 0.18, 0.18, out, 900);
  } else {
    burst('bandpass', 1250, 2.2, t, 0.045, 0.6, out, 750);
    burst('bandpass', 2900, 5, t + 0.012, 0.018, 0.36, out);
    tone('sine', 170, 62, t, 0.1, 0.5, out);
  }
}

/** Eine Rakete fährt in ihre Kammer: schwer, Stahl auf Stahl, dann rückt die Trommel weiter */
export function eingesteckt(k: Kit, n: number): void {
  const { t, out, tone, burst } = k;
  burst('bandpass', 800 + n * 40, 1.5, t, 0.1, 0.4, out, 1500);
  burst('bandpass', 1700 + n * 60, 3, t + 0.08, 0.03, 0.56, out);
  tone('sine', 150 + n * 6, 58, t + 0.08, 0.11, 0.5, out);
  for (let i = 0; i < 3; i++) burst('bandpass', 2700 + (i & 1) * 500, 8, t + 0.16 + i * 0.035, 0.012, 0.18, out);
}

/** Die Trommel des Granatwerfers: 0 der Hebel fällt, sie schwenkt aus; 1 sie schwenkt ein und rastet */
export function schwenkt({ t, out, tone, burst }: Kit, step: 0 | 1): void {
  if (step === 0) {
    burst('bandpass', 2300, 4, t, 0.022, 0.42, out);
    burst('bandpass', 800, 1.5, t + 0.04, 0.12, 0.26, out, 1500);
    burst('bandpass', 1500, 3, t + 0.15, 0.03, 0.4, out);
    tone('sine', 190, 88, t + 0.15, 0.06, 0.24, out);
  } else {
    burst('bandpass', 900, 1.5, t, 0.08, 0.24, out, 1700);
    burst('bandpass', 1400, 2.2, t + 0.08, 0.045, 0.66, out, 800);
    burst('bandpass', 3100, 5, t + 0.1, 0.018, 0.4, out);
    tone('sine', 180, 60, t + 0.08, 0.11, 0.56, out);
  }
}

/** Eine Granate rutscht in ihre Kammer, dann dreht er die Trommel weiter */
export function granate({ t, out, tone, burst }: Kit, n: number): void {
  burst('bandpass', 1000 + n * 40, 1.6, t, 0.07, 0.36, out, 620);
  burst('bandpass', 2000 + n * 70, 3.5, t + 0.05, 0.026, 0.5, out);
  tone('sine', 210 + n * 9, 96, t + 0.05, 0.07, 0.36, out);
  for (const d of [0.14, 0.19]) burst('bandpass', 3000 + d * 2000, 8, t + d, 0.012, 0.2, out);
}

/** Sie prallt irgendwo ab, beim `n`-ten Mal: ein schweres Stück Eisen auf Stein */
export function prallt({ t, out, tone, burst }: Kit, vol: number, n: number): void {
  const p = (1 + Math.min(5, n) * 0.07) * (1 + (Math.random() - 0.5) * 0.08);
  burst('bandpass', 1500 * p, 2.4, t, 0.03, 0.5 * vol, out, 800);
  tone('triangle', 610 * p, 560 * p, t, 0.09, 0.2 * vol, out);
  tone('sine', 240 * p, 110, t, 0.06, 0.4 * vol, out);
}

/** Sie liegt, und ihr Zünder ist scharf: zwei kurze Töne */
export function scharf({ t, out, tone, burst }: Kit, vol: number): void {
  burst('bandpass', 3600, 7, t, 0.012, 0.24 * vol, out);
  tone('square', 1320, 1320, t + 0.03, 0.035, 0.05 * vol, out);
  tone('square', 1760, 1760, t + 0.09, 0.05, 0.05 * vol, out);
}

/** Eine Granate zerspringt, `vol` = so nah: kürzer und härter als eine Rakete, danach pfeifen die Splitter */
export function platzt({ t, out, tone, burst }: Kit, vol: number): void {
  burst('highpass', 2800, 0.5, t, 0.035, 0.6 * vol, out);
  burst('lowpass', 3400, 0.8, t, 0.24, 0.95 * vol, out, 190);
  tone('sine', 142, 28, t, 0.42, 0.95 * vol, out);
  tone('square', 72, 30, t, 0.1, 0.18 * vol, out);
  burst('lowpass', 560, 0.6, t + 0.05, 0.8, 0.45 * vol, out, 70);
  for (let i = 0; i < 4; i++) {
    const f = 2600 + Math.random() * 2600;
    tone('sine', f, f * 0.55, t + 0.04 + Math.random() * 0.08, 0.22 + Math.random() * 0.16, 0.035 * vol, out);
    burst('bandpass', f, 6, t + 0.2 + Math.random() * 0.4, 0.016, 0.12 * vol, out);
  }
}

/** Eine Gravitationsgranate reißt den Raum auf, `vol` = so nah: Es knirscht und platzt, dann zieht es, gut zwei Sekunden lang und immer höher */
export function reisst({ t, out, tone, burst }: Kit, vol: number): void {
  burst('highpass', 3000, 0.6, t, 0.05, 0.5 * vol, out);
  for (let i = 0; i < 7; i++) burst('bandpass', 1500 + Math.random() * 3200, 4, t + i * 0.035 + Math.random() * 0.02, 0.03, 0.4 * vol, out, 500);
  tone('sine', 150, 26, t, 0.5, 0.95 * vol, out);
  tone('sawtooth', 900, 60, t, 0.28, 0.12 * vol, out);
  // (zwei Töne, die sich reiben, und darüber der Wind: lauter kurze Stücke, jedes höher und lauter als das vorige)
  for (let i = 0; i < 10; i++) {
    const k = i / 9,
      s = t + 0.14 + i * 0.235,
      f = 43 * 2 ** (0.9 * k);
    for (const d of [1, 1.055]) tone('sawtooth', f * d, f * d * 1.06, s, 0.3, (0.05 + 0.09 * k) * vol, out, 0.14);
    tone('sine', f * 1.5, f * 1.6, s, 0.3, (0.14 + 0.24 * k) * vol, out, 0.14);
    tone('sine', 430 + 800 * k, 480 + 860 * k, s, 0.26, (0.012 + 0.022 * k) * vol, out, 0.14);
    for (const d of [0, 0.118]) burst('bandpass', 260 + 900 * k, 1.1, s + d, 0.4, (0.2 + 0.42 * k) * vol, out, 460 + 1700 * k);
  }
}

/** ... er verschluckt einen, den `n`-ten: ein Schmatzen, das nach oben wegkippt und abreißt */
export function schluckt({ t, out, tone, burst }: Kit, vol: number, n: number): void {
  const p = 1 + Math.min(8, n) * 0.06;
  burst('bandpass', 420 * p, 2.2, t, 0.2, 0.55 * vol, out, 2100 * p);
  tone('sine', 95 * p, 330 * p, t, 0.17, 0.5 * vol, out, 0.05);
  tone('sine', 120, 38, t + 0.19, 0.12, 0.7 * vol, out);
  burst('bandpass', 700 * p, 3, t + 0.19, 0.06, 0.4 * vol, out, 240);
}

/** ... und fällt in sich zusammen: Einen Augenblick ist es still, dann schlägt die Luft in das Loch */
export function schlaegtZu({ t, out, tone, burst }: Kit, vol: number): void {
  burst('bandpass', 600, 1.6, t, 0.12, 0.4 * vol, out, 4200);
  const s = t + 0.13;
  burst('highpass', 2400, 0.5, s, 0.03, 0.55 * vol, out);
  burst('lowpass', 1700, 0.8, s, 0.3, 0.95 * vol, out, 90);
  tone('sine', 104, 20, s, 0.75, vol, out);
  burst('lowpass', 380, 0.6, s + 0.06, 1.1, 0.5 * vol, out, 45);
  for (const f of [1870, 2490]) tone('sine', f, f * 0.4, s + 0.02, 0.5, 0.03 * vol, out);
}

/** Eine Rakete geht hoch, `vol` = so nah: ein Riss, ein Schlag, der in den Boden fährt, und lange rollt es nach; dann fallen Brocken */
export function detoniert({ t, out, tone, burst }: Kit, vol: number): void {
  burst('highpass', 2400, 0.5, t, 0.05, 0.6 * vol, out);
  burst('lowpass', 3200, 0.7, t, 0.4, vol, out, 130);
  tone('sine', 118, 22, t, 0.7, vol, out);
  tone('square', 58, 24, t, 0.2, 0.22 * vol, out);
  burst('lowpass', 480, 0.6, t + 0.08, 1.5, 0.62 * vol, out, 50);
  burst('bandpass', 1100, 0.7, t + 0.05, 0.5, 0.3 * vol, out, 300);
  for (let i = 0; i < 6; i++) burst('bandpass', 1500 + Math.random() * 1800, 5, t + 0.45 + Math.random() * 0.6, 0.018, 0.12 * vol, out);
}

/** Der Vorderschaft: 0 zurück, 1 wieder vor */
export function pumpe({ t, out, tone, burst }: Kit, step: 0 | 1): void {
  const f = step ? 1.25 : 1;
  burst('bandpass', 1500 * f, 1.4, t, 0.06, 0.4, out, 2400 * f);
  burst('bandpass', 2500 * f, 4, t + 0.06, 0.022, 0.52, out);
  tone('sine', 210 * f, 96, t + 0.06, 0.06, 0.3, out);
}

/** Eine Patrone wird in die Röhre gedrückt */
export function patrone({ t, out, tone, burst }: Kit, n: number): void {
  burst('bandpass', 1700 + n * 60, 2.4, t, 0.04, 0.3, out, 2600);
  burst('bandpass', 3000 + n * 80, 6, t + 0.05, 0.016, 0.34, out);
  tone('triangle', 420 + n * 18, 380, t + 0.05, 0.04, 0.08, out);
}

/** Die Waffe kommt hoch: Leder, dann ein Griff um Stahl */
export function ziehen({ t, out, burst }: Kit, schwer: boolean): void {
  burst('bandpass', schwer ? 700 : 1100, 1.1, t, 0.12, 0.2, out, schwer ? 1300 : 2300);
  burst('bandpass', schwer ? 1900 : 2900, 4, t + 0.1, 0.02, 0.26, out);
}

/** Die Machete kommt aus der Scheide: Leder, dann singt der Stahl */
export function blank({ t, out, tone, burst }: Kit): void {
  burst('bandpass', 1500, 1.2, t, 0.09, 0.16, out, 3000);
  burst('bandpass', 4200, 3, t + 0.04, 0.16, 0.2, out, 6800);
  for (const [f, v] of [[2860, 0.05], [4310, 0.035], [6170, 0.02]]) tone('sine', f * 0.98, f, t + 0.08, 0.34, v, out, 0.02);
}

/** Ein Hieb durch die Luft: 0 von rechts, 1 zurück, 2 von oben, schwerer und tiefer */
export function schwung({ t, out, tone, burst }: Kit, n: number): void {
  const p = [1, 1.14, 0.7][n] * (1 + (Math.random() - 0.5) * 0.08),
    k = n === 2 ? 1.35 : 1;
  burst('bandpass', 620 * p, 1.1, t, 0.09 * k, 0.4 * k, out, 2700 * p);
  burst('bandpass', 2500 * p, 1.4, t + 0.075 * k, 0.12 * k, 0.32 * k, out, 520 * p);
  tone('sine', 3300 * p, 2500 * p, t + 0.05, 0.12, 0.018, out, 0.03);
}

/** Sie fährt in Fleisch; `schwer`: der Hieb von oben, `tot`: Er fällt davon */
export function schnitt({ t, out, tone, burst }: Kit, schwer: boolean, tot: boolean): void {
  const p = (1 + (Math.random() - 0.5) * 0.12) * (schwer ? 0.74 : 1),
    v = schwer ? 1 : 0.72;
  // der Schlag, das Reißen, dann etwas Nasses
  burst('highpass', 3200 * p, 0.8, t, 0.014, 0.34 * v, out);
  burst('lowpass', 1500 * p, 0.9, t, 0.1, 0.8 * v, out, 240);
  tone('sine', 165 * p, 48, t, 0.14, 0.7 * v, out);
  burst('bandpass', 950 * p, 2.2, t + 0.02, 0.13, 0.42 * v, out, 330);
  // (Knochen bricht)
  if (schwer || tot) for (const d of [0.012, 0.034, 0.05]) burst('bandpass', (1900 - d * 9000) * p, 6, t + d, 0.016, 0.5 * v, out);
  if (tot) burst('bandpass', 560 * p, 1.6, t + 0.09, 0.2, 0.26, out, 210);
}

/** Geworfen dreht sie sich durch die Luft, `vol` = so nah: ein Schwirren je halbe Umdrehung */
export function wirbelt({ t, burst, out }: Kit, vol: number): void {
  const p = 1 + (Math.random() - 0.5) * 0.12;
  burst('bandpass', 760 * p, 1.6, t, 0.05, 0.6 * vol, out, 1900 * p);
  burst('bandpass', 1900 * p, 1.8, t + 0.045, 0.06, 0.4 * vol, out, 620 * p);
}
/** ... und reißt sich los */
export function loest({ t, out, tone, burst }: Kit, vol: number): void {
  burst('bandpass', 1500, 2.2, t, 0.07, 0.8 * vol, out, 420);
  tone('triangle', 1250, 1720, t, 0.14, 0.13 * vol, out, 0.02);
}
/** Er fängt sie: der Griff klatscht in die Hand, die Klinge schwingt nach */
export function faengt({ t, out, tone, burst }: Kit): void {
  burst('lowpass', 1500, 0.9, t, 0.05, 0.6, out, 380);
  tone('sine', 190, 92, t, 0.07, 0.36, out);
  for (const [f, v] of [[1980, 0.05], [3120, 0.035]]) tone('triangle', f, f * 0.992, t + 0.012, 0.24, v, out);
}

/** Er spannt den Hahn, oder das Gewehr wird wach: Die zweite Taste liegt an */
export function gespannt({ t, out, tone, burst }: Kit): void {
  burst('bandpass', 1900, 5, t, 0.014, 0.5, out);
  burst('bandpass', 2900, 6, t + 0.05, 0.016, 0.6, out);
  tone('triangle', 340, 300, t + 0.05, 0.05, 0.12, out);
}
/** Das Ziel sitzt */
export function sitzt({ t, out, tone, burst }: Kit): void {
  burst('bandpass', 3600, 7, t, 0.012, 0.6, out);
  tone('sine', 620, 620, t, 0.09, 0.2, out);
  tone('sine', 930, 930, t + 0.05, 0.12, 0.2, out);
}
/** Unter dem Knall der Pistole, wenn er gezielt hat (`k` = wie lange, 0..1): ein Schlag mehr in den Magen, und es rollt nach */
export function schwer({ t, out, tone, burst }: Kit, k: number): void {
  tone('sine', 104, 26, t, 0.34, 0.9 * k, out);
  burst('lowpass', 1500, 0.7, t, 0.16, 0.6 * k, out, 160);
  burst('lowpass', 520, 0.6, t + 0.05, 0.6, 0.4 * k, out, 70);
  tone('sawtooth', 1500, 160, t, 0.12, 0.08 * k, out);
}
/** Der wievielte Gemerkte: jeder ein Stück höher */
export function gemerkt({ t, out, tone, burst }: Kit, n: number): void {
  const f = 520 * 2 ** ((n * 2) / 12);
  burst('bandpass', 4200, 6, t, 0.01, 0.4, out);
  tone('square', f, f, t, 0.045, 0.09, out);
  tone('sine', f * 2, f * 2, t + 0.03, 0.09, 0.18, out);
}
/** Der Laser gibt alles auf einmal her: Es kreischt auf, schlägt ein und stürzt in die Tiefe */
export function stoss({ t, out, tone, burst }: Kit, heiss: number): void {
  const v = 0.55 + 0.45 * heiss;
  burst('highpass', 2600, 0.7, t, 0.05, 0.5 * v, out);
  tone('sine', 150, 28, t, 0.42, 1 * v, out);
  tone('sawtooth', 1700 + 700 * heiss, 70, t, 0.34, 0.2 * v, out);
  tone('square', 880, 48, t + 0.015, 0.3, 0.12 * v, out);
  burst('bandpass', 3400, 1.2, t, 0.4, 0.5 * v, out, 240);
  burst('lowpass', 520, 0.6, t + 0.06, 0.7, 0.4 * v, out, 60);
}

/** Der Fernzünder: Er drückt, und draußen springt es an */
export function gezuendet({ t, out, tone, burst }: Kit): void {
  burst('bandpass', 2500, 5, t, 0.014, 0.7, out);
  tone('square', 1180, 1180, t + 0.012, 0.03, 0.1, out);
  tone('square', 1770, 1770, t + 0.05, 0.05, 0.1, out);
}

/** Sie trifft nur Stein */
export function stein({ t, out, tone, burst }: Kit): void {
  const p = 1 + (Math.random() - 0.5) * 0.1;
  burst('highpass', 3600, 0.8, t, 0.02, 0.36, out);
  for (const [f, v] of [[1730, 0.13], [2890, 0.1], [4470, 0.06]]) tone('triangle', f * p, f * p * 0.985, t, 0.26, v, out);
  burst('bandpass', 2600, 1.4, t + 0.02, 0.09, 0.16, out, 1300);
}

/** Munition aufgehoben */
export function schachtel({ t, out, tone, burst }: Kit): void {
  for (let i = 0; i < 3; i++) burst('bandpass', 2600 + i * 500, 6, t + i * 0.035, 0.018, 0.24, out);
  tone('triangle', 520, 780, t + 0.05, 0.1, 0.12, out);
}

/** Eine neue Waffe: durchgeladen, und ein tiefer Akkord dazu */
export function gefunden(k: Kit): void {
  pumpe(k, 0);
  pumpe({ ...k, t: k.t + 0.16 }, 1);
  for (const [i, f] of [110, 164.8, 220].entries()) {
    k.tone('sawtooth', f, f, k.t + 0.24 + i * 0.05, 0.5, 0.07, k.out, 0.02);
    k.tone('triangle', f * 2, f * 2, k.t + 0.24 + i * 0.05, 0.4, 0.09, k.out, 0.02);
  }
}
