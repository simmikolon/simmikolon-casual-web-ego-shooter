// Pakte: wer die nächste Welle am Altar ruft, darf sie sich schwerer machen – und bekommt dafür mehr, wenn er sie
// schafft. Ein Pakt gilt genau eine Welle. Hier stehen Last und Lohn als Zahlen; angeboten, geschlossen und
// eingelöst werden sie in ai/pact.ts.
import type { RGB } from '../../gfx/renderer';

export type PactId = 'haste' | 'glass' | 'dearth' | 'host' | 'brutes' | 'marks';
export interface PactDef {
  name: string;
  desc: string;
  col: RGB;
  /** frühestens für diese Welle */
  from: number;
  /** schwerer Pakt: der Lohn ist ein Segen */
  hard?: boolean;
  /** Tempo der Brut (Vielfaches) */
  speed?: number;
  /** Schaden, den man einsteckt (Vielfaches) */
  hurt?: number;
  /** Kontingent der Welle (Vielfaches) – und so viel dichter kommt es */
  flow?: number;
  pace?: number;
  /** so viele Kolosse bringt jeder Schub zusätzlich */
  brutes?: number;
  /** so viel wahrscheinlicher trägt ein Monster ein Mal */
  marks?: number;
  /** Gefallene lassen keine Herzen fallen */
  dearth?: boolean;
}
export const PACTS: Record<PactId, PactDef> = {
  haste: { name: 'EILE', desc: 'DIE BRUT IST SCHNELLER', col: [1, 0.55, 0.3], from: 2, speed: 1.2 },
  glass: { name: 'BLÖSSE', desc: 'TREFFER SCHMERZEN 30% MEHR', col: [1, 0.4, 0.5], from: 2, hurt: 1.3 },
  dearth: { name: 'DÜRRE', desc: 'DIE BRUT LÄSST KEINE HERZEN FALLEN', col: [0.9, 0.8, 0.5], from: 2, dearth: true },
  host: { name: 'ÜBERMACHT', desc: 'ES KOMMEN DOPPELT SO VIELE', col: [0.95, 0.35, 1], from: 3, hard: true, flow: 2, pace: 1.5 },
  brutes: { name: 'KOLOSSE', desc: 'IMMER WIEDER DREI KOLOSSE DAZU', col: [1, 0.3, 0.25], from: 5, hard: true, brutes: 3 },
  marks: { name: 'MALE', desc: 'JEDES ZWEITE MONSTER IST GEZEICHNET', col: [0.6, 0.55, 1], from: 5, hard: true, marks: 0.5 },
};
export const PACT_IDS = Object.keys(PACTS) as PactId[];

export type WageId = 'boon' | 'life' | 'powers' | 'souls' | 'points' | 'riches';
export const WAGES: Record<WageId, { name: string }> = {
  boon: { name: 'EIN SEGEN' },
  life: { name: 'VOLLES LEBEN' },
  powers: { name: 'ZWEI KRAFTGABEN' },
  souls: { name: 'VIELE SEELEN' },
  points: { name: '5% MEHR PUNKTE' },
  riches: { name: '15% MEHR PUNKTE' },
};
/** Der Lohn der leichten Pakte */
export const LIGHT_WAGES: WageId[] = ['life', 'powers', 'souls'];
/** In der letzten Welle nützt keiner davon mehr, ein Segen auch nicht: dann gibt es Punkte, so viel vom Stand (leichte, schwere Pakte) */
export const WAGE_POINTS = { points: 0.05, riches: 0.15 } as const;
/** So viel der Seelenschale füllt „viele Seelen“ */
export const WAGE_SOULS = 0.4;

/** Ab dieser Welle bietet der Altar Pakte an – vorher ruft er sie einfach */
export const PACT_FROM = 2;
/** Nach einem erfüllten schweren Pakt bietet der Altar erst für die so vielte Welle danach wieder einen an */
export const PACT_HARD_EVERY = 4;
