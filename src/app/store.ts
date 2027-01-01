// Was der Browser sich merkt (localStorage, Vorsilbe „neongruft.“): Einstellungen, Bestwerte, Freischaltungen, Hinweise.
import { ARENAS } from '../game/arenas';
import { DIFFICULTIES, DIFF_LEGACY } from '../game/difficulty';

export const store = {
  get(key: string, fallback: number): number {
    try {
      const v = localStorage.getItem('neongruft.' + key);
      return v === null || isNaN(Number(v)) ? fallback : Number(v);
    } catch {
      return fallback;
    }
  },
  set(key: string, v: number): void {
    try {
      localStorage.setItem('neongruft.' + key, String(v));
    } catch {
      /* privater Modus o. Ä. – dann wird eben nichts gemerkt */
    }
  },
  /** Etwas Größeres, als JSON (null: weg damit) */
  lies<V>(key: string): V | null {
    try {
      return JSON.parse(localStorage.getItem('neongruft.' + key) ?? 'null') as V | null;
    } catch {
      return null;
    }
  },
  leg(key: string, v: unknown): void {
    try {
      if (v === null) localStorage.removeItem('neongruft.' + key);
      else localStorage.setItem('neongruft.' + key, JSON.stringify(v));
    } catch {
      /* siehe oben */
    }
  },
};

/**
 * Speicher-Schlüssel je Arena und Schwierigkeitsgrad. Die erste Arena behält die Namen aus der
 * Zeit, als es nur sie gab – und der Templer die aus der Zeit vor den Schwierigkeitsgraden: so
 * hart war die Gruft damals, also gehören ihm die alten Bestwerte.
 */
export const keyOf = (what: string, i: number, d: number): string => (i === 0 ? what : what + '.' + ARENAS[i].id) + (d === DIFF_LEGACY ? '' : '@' + DIFFICULTIES[d].id);
