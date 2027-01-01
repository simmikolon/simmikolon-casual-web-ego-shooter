// Wie ein Söldner zielt: wie ein Mensch, nicht wie eine Maschine. Dreierlei lässt ihn danebenschießen:
//
//   der Schreck    sieht er einen Neuen, liegt er erst weit daneben und findet dann hin (fehler, findet)
//   die Hand       ganz ruhig wird sie nie: Sie wandert um das Ziel, unter Dauerfeuer und im Laufen weiter, und ein Treffer reißt sie weg (wackelt)
//   das Auge       er sieht einen dort, wo er eben noch war. Wer läuft, den muss er schätzen; wer Haken schlägt, ist schon woanders (hinkt, haeltVor)
//
// Alle Zahlen dazu stehen je Stufe in data.ts. Gemessen (Pistole, drei bis dreizehn Schritt): README, Abschnitt Deathmatch.
import { rand } from '../../core/util';
import type { Koennen } from './data';
import type { Kaempfer } from './kaempfer';

/** So lange (s) hängt die Hand ungefähr auf derselben Seite, ehe sie hinüberwandert */
const TRAEGE = 0.45;
/** So viel unruhiger wird sie: im Laufen, nach einer Sekunde Dauerfeuer, und so weit (Vielfaches) reißt sie ein Treffer weg */
const LAEUFT = 0.25,
  RUECKT = 0.5,
  ZUCKT = 1.6;

interface Blick {
  t: number;
  x: number;
  z: number;
}

/** Ungefähr eine Glockenkurve, im Mittel 0, Streuung 1 */
const glocke = (): number => (Math.random() + Math.random() + Math.random() - 1.5) * 2;

export class Hand {
  /** so weit (Bogenmaß) liegt er noch daneben, weil er eben erst hinsah; so weit irrt die Hand */
  ab = 0;
  private irrt = 0;
  private feuer = 0;
  /** wo sein Ziel zuletzt war: Der erste Eintrag ist, was sein Auge gerade sieht */
  private blicke: Blick[] = [];

  /** Ein anderer steht vor ihm (oder derselbe wieder): von vorn */
  neu(k: Koennen): void {
    this.ab = k.fehler * rand(0.6, 1.3) * (Math.random() < 0.5 ? -1 : 1);
    this.blicke.length = 0;
  }

  /** Er wurde getroffen (unter Dauerfeuer nicht bei jeder Kugel aufs Neue: Sonst träfe er gar nichts mehr) */
  zuckt(k: Koennen): void {
    if (Math.abs(this.irrt) > k.wackelt * 2) return;
    this.irrt += k.wackelt * ZUCKT * (Math.random() < 0.5 ? -1 : 1);
  }

  /** In welche Richtung hält er jetzt auf ihn? tempo: so schnell (Schritt je Sekunde) fliegt, was er schießt (0: trifft sofort) */
  auf(k: Koennen, x: number, z: number, ziel: Kaempfer, tempo: number, laeuft: boolean, feuert: boolean, zeit: number, dt: number): number {
    const B = this.blicke;
    B.push({ t: zeit, x: ziel.x, z: ziel.z });
    while (B.length > 2 && B[1].t <= zeit - k.hinkt) B.shift();
    // was er sieht, ist ein wenig alt; wie schnell der andere da lief, schätzt er aus den ersten Bildern davon
    const a = B[0],
      b = B[Math.min(B.length - 1, 4)],
      alt = zeit - a.t,
      dauer = b.t - a.t;
    const vx = dauer > 0.01 ? (b.x - a.x) / dauer : 0,
      vz = dauer > 0.01 ? (b.z - a.z) / dauer : 0;
    const d = Math.hypot(a.x - x, a.z - z);
    const vor = (alt + (tempo ? d / tempo : 0)) * k.haeltVor;
    this.ab *= Math.exp(-k.findet * dt);
    this.feuer = Math.max(0, Math.min(1, this.feuer + (feuert ? dt : -dt * 2)));
    const weit = k.wackelt * (1 + (laeuft ? LAEUFT : 0) + RUECKT * this.feuer);
    this.irrt += (-this.irrt * dt) / TRAEGE + weit * Math.sqrt((2 * dt) / TRAEGE) * glocke();
    return Math.atan2(a.z + vz * vor - z, a.x + vx * vor - x) + this.ab + this.irrt;
  }
}
