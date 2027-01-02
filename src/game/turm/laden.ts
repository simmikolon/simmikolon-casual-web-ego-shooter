// Der Laden im gläsernen Aufzug: Auf jeder Fahrt geht er von selbst auf und verkauft Waffen, Munition und Segen gegen das Geld aus den Etagen (kasse.ts).
// Hier steht, was es gibt und was es kostet; gezeichnet wird er in hud/laden.ts, bedient in app/menus/laden.ts, und der Autopilot kauft in bot.ts.
//
//   Waffen     was er noch nicht hat, das Neueste zuerst. Jede gibt es ein paar Etagen früher, als sie irgendwo herumliegt (`ab`): Wer spart, hat sie eher.
//              Andere Munition (Dum-Dum …) gibt es erst zu der Waffe, in die sie gehört
//   Munition   alles auf einmal, oder kistenweise, was am leersten ist
//   Segen      vier zur Wahl, jeder einmal je Fahrt. Je mehr er schon hat, desto teurer. Gehen sie aus, gibt es mehr Höchstleben und ein Lebenslicht
//
// Die Preise eines Besuchs stehen fest, sobald die Tür aufgeht.
import { KALIBER, type Kaliber, WAFFEN, WAFFEN_IDS, type WaffenId } from '../data/arsenal';
import { PERKS, type PerkId } from '../data/perks';
import type { RGB } from '../../gfx/renderer';
import { CANDLE } from '../common';
import type { Game } from '../game';
import { GELD } from './kasse';

export type Bereich = 'waffen' | 'munition' | 'segen';
export const BEREICHE: readonly Bereich[] = ['waffen', 'munition', 'segen'];
/** So viele Zeilen hat ein Bereich höchstens */
export const ZEILEN = 5;

interface Angebot {
  id: WaffenId;
  /** die zweite, für die linke Hand */
  paar?: boolean;
  /** ab der Fahrt zu dieser Etage (die wievielte, ab 0) */
  ab: number;
  preis: number;
}
const WAFFEN_PREIS: readonly Angebot[] = [
  { id: 'flinte', ab: 1, preis: 150 },
  { id: 'pistole', paar: true, ab: 1, preis: 150 },
  { id: 'uzi', ab: 1, preis: 200 },
  { id: 'uzi', paar: true, ab: 3, preis: 250 },
  { id: 'dumdum', ab: 4, preis: 250 },
  { id: 'doppelflinte', ab: 4, preis: 300 },
  { id: 'spreng', ab: 5, preis: 300 },
  { id: 'granatwerfer', ab: 6, preis: 400 },
  { id: 'plasma', ab: 7, preis: 450 },
  { id: 'superschrot', ab: 9, preis: 400 },
  { id: 'laser', ab: 9, preis: 500 },
  { id: 'plasmagewehr', ab: 10, preis: 550 },
  { id: 'gravitation', ab: 11, preis: 500 },
  { id: 'chaingun', ab: 12, preis: 650 },
  { id: 'raketenwerfer', ab: 13, preis: 700 },
];
/** Eine Kiste (so viel, wie bei der Waffe dabei ist) – und alles auf einmal ist etwas billiger */
const KISTE: Record<Kaliber, number> = { schrot: 40, neun: 40, zelle: 60, gurt: 60, kristall: 60, granate: 70, rakete: 80, dumdum: 60, spreng: 70, super: 70, riss: 80 };
const ALLES = 0.8;
/** Ein Segen, wenn er schon n hat (Stufen): Anfangs steigt der Preis langsam, am Ende schnell, damit sie nicht auf halber Höhe ausgehen */
const segenPreis = (n: number): number => auf10(150 + 15 * n + 0.8 * n * n);
const SEGEN_ZAHL = 4;
/** Hat er sie fast alle: so viel Höchstleben (zum Preis eines Segens), und ein Lebenslicht */
const LEBEN = 15,
  LICHT = 1200;
/** So viel vom Preis bringt eine Waffe, die er schon hat */
const DOPPELT = 0.4;
const auf10 = (n: number): number => Math.round(n / 10) * 10;
/** Er findet, was er schon hat: So viel ist es wert */
export const doppelt = (id: WaffenId): number => auf10(DOPPELT * (WAFFEN_PREIS.find((w) => w.id === id)?.preis ?? 200));

export interface Ware {
  name: string;
  desc: string;
  col: RGB;
  /** ihr Bild: eine Waffe, ein Segen (sonst keines) */
  waffe?: WaffenId;
  paar?: boolean;
  segen?: PerkId;
  /** ... oder Munition */
  cal?: Kaliber;
  preis: number;
  /** '' = zu haben; sonst steht das statt des Preises da */
  fort: string;
  kauf(): void;
}

export class Laden {
  /** Er steht offen, und solange hält das Spiel an */
  offen = true;
  /** Was er gekauft hat (für die Auswertung) */
  readonly gekauft: string[] = [];
  readonly waren: Record<Bereich, Ware[]>;

  constructor(
    private readonly g: Game,
    private readonly etage: number,
  ) {
    this.waren = { waffen: this.waffen(), munition: [], segen: this.segen() };
    this.waren.munition = this.munition();
  }

  get geld(): number {
    return this.g.turm!.kasse.geld;
  }
  /** Könnte er das jetzt kaufen? */
  geht(w: Ware): boolean {
    return !w.fort && w.preis <= this.geld;
  }
  /** Er kauft es (false: Es ist weg, oder es reicht nicht) */
  kauf(w: Ware): boolean {
    if (!this.geht(w) || !this.g.turm!.kasse.zahlt(w.preis)) return false;
    w.kauf();
    this.gekauft.push(w.name);
    return true;
  }

  private waffen(): Ware[] {
    const a = this.g.rules.arsenal!;
    const hat = (id: WaffenId, paar?: boolean): boolean => (a.besitz.get(id)?.haende.length ?? 0) > (paar ? 1 : 0);
    return WAFFEN_PREIS.filter(({ id, paar, ab }) => {
      const erst = paar ? id : WAFFEN[id].statt;
      return ab <= this.etage && !hat(id, paar) && (!erst || hat(erst));
    })
      .reverse()
      .slice(0, ZEILEN)
      .map(({ id, paar, preis }) => {
        const d = WAFFEN[id];
        const w: Ware = {
          name: paar ? d.paar!.name : d.eine.name,
          desc: paar ? 'ONE IN EACH HAND' : d.sagt,
          col: d.col,
          waffe: id,
          paar,
          preis,
          fort: '',
          kauf: () => {
            w.fort = 'YOURS';
            a.nimm(id);
            a.zieh(id);
            // (womöglich frisst sie etwas, das es hier bisher nicht gab)
            this.waren.munition = this.munition();
          },
        };
        return w;
      });
  }

  private munition(): Ware[] {
    const a = this.g.rules.arsenal!;
    const fehlt = (k: Kaliber): number => Math.max(0, Math.floor(KALIBER[k].most - a.vorrat[k]));
    const alle = a.kaliber.sort((x, y) => a.vorrat[x] / KALIBER[x].most - a.vorrat[y] / KALIBER[y].most);
    if (!alle.length) return [];
    const kisten = alle.slice(0, ZEILEN - 1).map((k) => {
      const d = KALIBER[k];
      const w: Ware = {
        name: '',
        desc: '',
        col: d.col,
        cal: k,
        waffe: WAFFEN_IDS.find((id) => WAFFEN[id].kaliber === k && a.besitz.has(id)),
        preis: 0,
        fort: '',
        kauf: () => {
          a.vorrat[k] += Math.min(d.start, fehlt(k));
          stellt();
        },
      };
      return { k, w };
    });
    const voll: Ware = {
      name: 'FILL UP EVERYTHING',
      desc: 'ALL AMMO FOR ALL YOUR WEAPONS',
      col: GELD,
      preis: 0,
      fort: '',
      kauf: () => {
        for (const k of a.kaliber) a.vorrat[k] += fehlt(k);
        stellt();
      },
    };
    /** Wie viel fehlt, und was das kostet: nach jedem Kauf neu */
    const stellt = (): void => {
      for (const { k, w } of kisten) {
        const n = Math.min(KALIBER[k].start, fehlt(k));
        w.name = KALIBER[k].name + (n ? ' +' + n : '');
        w.desc = `YOU CARRY ${Math.floor(a.vorrat[k])} OF ${KALIBER[k].most}`;
        w.preis = Math.max(5, Math.ceil((KISTE[k] * n) / KALIBER[k].start / 5) * 5);
        w.fort = n ? '' : 'FULL';
      }
      const summe = a.kaliber.reduce((n, k) => n + (KISTE[k] * fehlt(k)) / KALIBER[k].start, 0);
      voll.preis = Math.ceil((summe * ALLES) / 5) * 5;
      voll.fort = summe ? '' : 'FULL';
    };
    stellt();
    return [voll, ...kisten.map((x) => x.w)];
  }

  /** Welche Segen: gemischt, und einer davon gehört immer zum Schub, solange dort noch einer offen ist (wie bei jeder Wahl, Game.offer) */
  private zurWahl(): PerkId[] {
    const { g } = this;
    const pool = g.rules.perks.filter((id) => g.perks[id] < PERKS[id].max);
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    const ids = pool.slice(0, SEGEN_ZAHL);
    const schub = pool.find((id) => PERKS[id].dash);
    if (schub && !ids.includes(schub)) ids[ids.length - 1] = schub;
    return ids;
  }

  private segen(): Ware[] {
    const { g } = this;
    const preis = segenPreis(Object.values(g.perks).reduce((n, v) => n + v, 0));
    const einmal = (w: Omit<Ware, 'preis' | 'fort'>, zu = preis): Ware => {
      const ware: Ware = {
        ...w,
        preis: zu,
        fort: '',
        kauf: () => {
          ware.fort = 'YOURS';
          w.kauf();
        },
      };
      return ware;
    };
    const out = this.zurWahl().map((id) => {
      const p = PERKS[id];
      return einmal({
        name: p.name + (p.max > 1 ? ` ${g.perks[id] + 1}/${p.max}` : ''),
        desc: g.rules.perkWords(id).desc,
        col: p.col,
        segen: id,
        kauf: () => g.takePerk(id),
      });
    });
    // (gegen Ende hat er fast alle: Was frei bleibt, füllen Leben und Lebenslicht)
    if (out.length < SEGEN_ZAHL)
      out.push(
        einmal({
          name: `+${LEBEN} MAX HEALTH`,
          desc: 'AND FULLY HEALED',
          col: PERKS.heart.col,
          segen: 'heart',
          kauf: () => {
            g.maxHp += LEBEN;
            g.hp = g.maxHp;
          },
        }),
      );
    if (out.length < SEGEN_ZAHL && g.lives < g.livesMax) out.push(einmal({ name: 'LIFELIGHT', desc: 'FIRST THE CANDLE DIES, THEN YOU', col: CANDLE, segen: 'phoenix', kauf: () => g.lives++ }, LICHT));
    return out;
  }
}
